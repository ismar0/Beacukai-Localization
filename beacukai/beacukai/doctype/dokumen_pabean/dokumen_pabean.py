import frappe
import json
from frappe.model.document import Document
from frappe.utils import getdate, nowdate



class DokumenPabean(Document):
    def autoname(self):
        self.name = self.nomor_aju = generate_nomor_aju(self, increment=True)

    def before_save(self):
        """Simpan daftar Barang lama sebelum child table diperbarui."""
        self.flags.old_barang_names = []

        if not self.is_new() and self.name:
            self.flags.old_barang_names = frappe.get_all(
                "Barang",
                filters={
                    "parent": self.name,
                    "parenttype": "Dokumen Pabean",
                    "parentfield": "table_wpnz"
                },
                pluck="name"
            )

    def on_update(self):
        """Simpan nested Barang Tarif secara manual."""
        self.save_nested_barang_tarif()

    def onload(self):
        """Muat nested Barang Tarif saat Dokumen Pabean dibuka."""
        if not self.name:
            return

        for barang in self.get("table_wpnz") or []:
            tarif_rows = frappe.get_all(
                "Barang Tarif",
                filters={
                    "parent": barang.name,
                    "parenttype": "Barang",
                    "parentfield": "table_sblq"
                },
                fields=[
                    "name",
                    "idx",
                    "seri_barang_tarif",
                    "kode_pungutan",
                    "kode_tarif",
                    "tarif",
                    "kode_fasilitas",
                    "tarif_fasilitas",
                    "nilai_bayar",
                    "nilai_fasilitas",
                    "nilai_sudah_di_lunasi",
                    "kode_satuan",
                    "jumlah_satuan",
                    "seri_barang"
                ],
                order_by="idx asc"
            )

            for tarif in tarif_rows:
                tarif["doctype"] = "Barang Tarif"
                tarif["parent"] = barang.name
                tarif["parenttype"] = "Barang"
                tarif["parentfield"] = "table_sblq"

            barang.table_sblq = tarif_rows

    def save_nested_barang_tarif(self):
        """Sinkronisasi nested child table Barang Tarif ke database."""

        barang_rows = self.get("table_wpnz") or []

        current_barang_names = [
            row.name for row in barang_rows if row.name
        ]

        old_barang_names = getattr(
            self.flags, "old_barang_names", []
        )

        all_barang_names = list(set(
            old_barang_names + current_barang_names
        ))

        # Hapus tarif lama agar tidak terjadi duplikasi.
        # Termasuk tarif milik Barang yang sudah dihapus.
        if all_barang_names:
            placeholders = ", ".join(["%s"] * len(all_barang_names))

            frappe.db.sql(
                f"""
                    DELETE FROM `tabBarang Tarif`
                    WHERE parenttype = 'Barang'
                      AND parentfield = 'table_sblq'
                      AND parent IN ({placeholders})
                """,
                tuple(all_barang_names)
            )

        fields = [
            "seri_barang_tarif",
            "kode_pungutan",
            "kode_tarif",
            "tarif",
            "kode_fasilitas",
            "tarif_fasilitas",
            "nilai_bayar",
            "nilai_fasilitas",
            "nilai_sudah_di_lunasi",
            "kode_satuan",
            "jumlah_satuan",
            "seri_barang"
        ]

        columns = [
            "name",
            "creation",
            "modified",
            "modified_by",
            "owner",
            "docstatus",
            "idx",
            "parent",
            "parenttype",
            "parentfield"
        ] + fields

        column_sql = ", ".join(f"`{field}`" for field in columns)
        value_sql = ", ".join(["%s"] * len(columns))

        now = frappe.utils.now_datetime()
        user = frappe.session.user

        for barang in barang_rows:
            tarif_rows = barang.get("table_sblq") or []

            for idx, tarif in enumerate(tarif_rows, start=1):
                values = [
                    tarif.get("name") or frappe.generate_hash(length=10),
                    now,
                    now,
                    user,
                    user,
                    0,
                    idx,
                    barang.name,
                    "Barang",
                    "table_sblq"
                ]

                for field in fields:
                    value = tarif.get(field)

                    if field in (
                        "seri_barang_tarif",
                        "seri_barang",
                        "tarif",
                        "tarif_fasilitas",
                        "nilai_bayar",
                        "nilai_fasilitas",
                        "nilai_sudah_di_lunasi",
                        "jumlah_satuan"
                    ):
                        value = value or 0

                    values.append(value)

                frappe.db.sql(
                    f"""
                        INSERT INTO `tabBarang Tarif`
                        ({column_sql})
                        VALUES ({value_sql})
                    """,
                    tuple(values)
                )

@frappe.whitelist()
def generate_nomor_aju(doc, increment=False):
    settings = frappe.get_single("CEISA Settings")
    abbr = settings.abbr or ""
    bctype = (doc.get("bctype") or "40").zfill(4)
    bctype_final = f"{abbr}{bctype}"
    kppbc = (settings.kppbc or "071300").zfill(6)
    tanggal = getdate(doc.get("tanggal_aju") or nowdate())
    tanggal_str = tanggal.strftime("%Y%m%d")
    tahun_str = tanggal.strftime("%Y")

    counter_prefix = f"{bctype_final}{kppbc}{tahun_str}"
    nomor_aju_prefix = f"{bctype_final}{kppbc}{tanggal_str}"


    frappe.db.begin()

    settings.reload()
    counter_map = {}
    if settings.nomor_aju_counter:
        try:
            counter_map = json.loads(settings.nomor_aju_counter)
        except json.JSONDecodeError:
            pass

    current_count = counter_map.get(counter_prefix, 0)
    max_try = 10

    while max_try > 0:
        next_number = current_count + 1
        calon_nomor = f"{nomor_aju_prefix}{str(next_number).zfill(6)}"
        if not frappe.db.exists("Dokumen Pabean", calon_nomor):
            break
        current_count += 1
        max_try -= 1

    if increment:
        counter_map[counter_prefix] = next_number
        settings.nomor_aju_counter = json.dumps(counter_map, indent=2)
        settings.save(ignore_permissions=True)

    frappe.db.commit()

    return calon_nomor

@frappe.whitelist()
def generate_nomor_aju_api(bctype, tanggal_aju):
    dummy_doc = frappe._dict({
        "bctype": bctype,
        "tanggal_aju": getdate(tanggal_aju)
    })
    return generate_nomor_aju(dummy_doc)

# def tambah_entitas_otomatis(doc):
#     settings = frappe.get_single("CEISA Settings")
#     jenis_entitas_list = ["3", "7"]
#     seri = 1

#     for kode in jenis_entitas_list:
#         ent = doc.append("table_bdwa", {})  # fieldname dari child Entitas
#         ent.jenis_entitas = kode
#         ent.seri_entitas = seri
#         ent.nama_entitas = settings.perusahaan
#         ent.alamat_entitas = settings.alamat
#         ent.nomor_identitas = settings.nitku
#         ent.nib = settings.nib
#         ent.no_ijin_entitas = settings.skep_no
#         ent.tanggal_ijin_entitas = settings.skep_date
#         seri += 1

@frappe.whitelist()
def get_barang_tarif(parent):
    if not frappe.has_permission(
        "Dokumen Pabean",
        "read",
        parent
    ):
        frappe.throw("Tidak memiliki izin membaca dokumen.")

    barang_rows = frappe.get_all(
        "Barang",
        filters={
            "parent": parent,
            "parenttype": "Dokumen Pabean",
            "parentfield": "table_wpnz"
        },
        fields=["name"],
        order_by="idx asc"
    )

    result = {}

    for barang in barang_rows:
        result[barang.name] = frappe.get_all(
            "Barang Tarif",
            filters={
                "parent": barang.name,
                "parenttype": "Barang",
                "parentfield": "table_sblq"
            },
            fields=[
                "name",
                "idx",
                "seri_barang_tarif",
                "kode_pungutan",
                "kode_tarif",
                "tarif",
                "kode_fasilitas",
                "tarif_fasilitas",
                "nilai_bayar",
                "nilai_fasilitas",
                "nilai_sudah_di_lunasi",
                "kode_satuan",
                "jumlah_satuan",
                "seri_barang"
            ],
            order_by="idx asc"
        )

    return result