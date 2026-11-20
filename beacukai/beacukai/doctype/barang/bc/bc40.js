window.BC40 = {

    /* =================================================
       INIT
    ================================================= */

    init(frm) {
        BarangCommon.init(frm, {
            onAdd: () => this.openDialog(frm),
            onEdit: row => this.openDialog(frm, row),
            renderTarif: name => this.renderTarif(frm, name)
        });
    },


    /* =================================================
       DEFAULT TARIF
    ================================================= */

    getDefaultTarif(kode_pungutan) {
        const defaults = {
            "PPN": {
                kode_tarif: "1",
                tarif: 11
            },
            "PPH": {
                kode_tarif: "1",
                tarif: 2.5
            }
        };

        return defaults[kode_pungutan] || null;
    },


    /* =================================================
       PERHITUNGAN PUNGUTAN BC 40
    ================================================= */

    calculateTarif(values) {
        const harga = flt(values.harga_penyerahan);
        const diskon = flt(values.diskon);
        const jasa = flt(values.nilai_jasa);

        const dpp = Math.max(0, harga - diskon + jasa);

        const nilai_pungutan =
            dpp * flt(values.tarif) / 100;

        const nilai_fasilitas =
            nilai_pungutan * flt(values.tarif_fasilitas) / 100;

        const nilai_bayar =
            nilai_pungutan - nilai_fasilitas;

        return {
            dpp: dpp,
            nilai_pungutan: nilai_pungutan,
            nilai_fasilitas: nilai_fasilitas,
            nilai_bayar: nilai_bayar
        };
    },


    /* =================================================
       CSS DIALOG
    ================================================= */

    loadStyle() {
        if (document.getElementById("barang-bc40-style")) return;

        const css = `
            .barang-dialog-section {
                background: var(--card-bg);
                border: 1px solid var(--border-color);
                border-radius: 10px;
                padding: 16px;
                margin-bottom: 16px;
            }

            .barang-dialog-section-title {
                font-size: 14px;
                font-weight: 600;
                margin-bottom: 14px;
                color: var(--heading-color);
            }

            .barang-dialog-grid {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 12px;
                align-items: start;
            }

            .barang-dialog-card {
                border: 1px solid var(--border-color);
                border-radius: 8px;
                padding: 12px;
                min-width: 0;
            }

            .barang-dialog-card h6 {
                font-weight: 600;
                font-size: 13px;
                margin: 0 0 14px;
                color: #364152;
            }

            .barang-card-jenis {
                background: #eaf3ff;
            }

            .barang-card-jumlah {
                background: #eaf7ef;
            }

            .barang-card-harga {
                background: #fff5e5;
            }

            .barang-card-pajak {
                background: #f2edff;
            }

            .barang-dialog-card .frappe-control {
                margin-bottom: 12px;
            }

            .barang-dialog-card .frappe-control:last-child {
                margin-bottom: 0;
            }

            .barang-dialog-card .form-control {
                background-color: #ffffff !important;
                border: 1px solid #dce2e9 !important;
                border-radius: 6px;
                color: #334155 !important;
                box-shadow: none !important;
            }

            .barang-dialog-card .form-control:focus {
                border-color: #8bb8e8 !important;
                box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.08) !important;
            }

            .barang-dialog-card .control-label {
                color: #475569;
                font-weight: 500;
            }

            .barang-dialog-card .like-disabled-input {
                background-color: #ffffff !important;
            }

            .barang-pajak-fields {
                display: grid;
                grid-template-columns: 1.2fr 1.2fr 0.8fr;
                gap: 12px;
                align-items: start;
            }

            .barang-pajak-fields .frappe-control {
                margin-bottom: 0;
                min-width: 0;
            }

            @media (max-width: 767px) {
                .barang-dialog-grid,
                .barang-pajak-fields {
                    grid-template-columns: 1fr;
                }
            }

            [data-theme="dark"] .barang-card-jenis {
                background: #26374b;
            }

            [data-theme="dark"] .barang-card-jumlah {
                background: #263c32;
            }

            [data-theme="dark"] .barang-card-harga {
                background: #463a29;
            }

            [data-theme="dark"] .barang-card-pajak {
                background: #39304f;
            }

            [data-theme="dark"] .barang-dialog-card h6 {
                color: var(--text-color);
            }
        `;

        $("<style>", {
            id: "barang-bc40-style",
            text: css
        }).appendTo("head");
    },


    /* =================================================
       DIALOG TAMBAH / EDIT BARANG
    ================================================= */

    openDialog(frm, barang_row = null) {
        this.loadStyle();

        const is_edit = !!barang_row;

        // Barang Tarif berada di dalam masing-masing Barang.
        const tarif_existing = (
            is_edit &&
            Array.isArray(barang_row.table_sblq)
        )
            ? barang_row.table_sblq[0]
            : null;

        const dialog = new frappe.ui.Dialog({
            title: is_edit
                ? __("Edit Barang BC 4.0")
                : __("Tambah Barang BC 4.0"),

            size: "extra-large",

            fields: [

                // SECTION IDENTITAS
                {
                    fieldtype: "HTML",
                    fieldname: "section_identitas",
                    options: `
                        <div class="barang-dialog-section">
                            <div class="barang-dialog-section-title">
                                Identitas & Harga
                            </div>

                            <div class="barang-dialog-grid">

                                <div class="barang-dialog-card barang-card-jenis"
                                     data-card="jenis">
                                    <h6>Jenis Barang</h6>
                                    <div class="barang-card-fields"></div>
                                </div>

                                <div class="barang-dialog-card barang-card-jumlah"
                                     data-card="jumlah">
                                    <h6>Jumlah, Berat, Volume</h6>
                                    <div class="barang-card-fields"></div>
                                </div>

                                <div class="barang-dialog-card barang-card-harga"
                                     data-card="harga">
                                    <h6>Harga & Nilai</h6>
                                    <div class="barang-card-fields"></div>
                                </div>

                            </div>
                        </div>
                    `
                },

                // JENIS BARANG
                {
                    fieldtype: "Data",
                    fieldname: "hscode",
                    label: __("HS Code / Pos Tarif")
                },
                {
                    fieldtype: "Data",
                    fieldname: "kode_barang",
                    label: __("Kode Barang")
                },
                {
                    fieldtype: "Data",
                    fieldname: "uraian_barang",
                    label: __("Uraian Barang")
                },
                {
                    fieldtype: "Data",
                    fieldname: "merk",
                    label: __("Merk")
                },
                {
                    fieldtype: "Data",
                    fieldname: "tipe",
                    label: __("Tipe")
                },
                {
                    fieldtype: "Data",
                    fieldname: "ukuran",
                    label: __("Ukuran")
                },
                {
                    fieldtype: "Data",
                    fieldname: "spesifikasi_lain",
                    label: __("Spek Lain")
                },

                // JUMLAH, BERAT, VOLUME
                {
                    fieldtype: "Float",
                    fieldname: "jumlah",
                    label: __("Jumlah Barang")
                },
                {
                    fieldtype: "Link",
                    fieldname: "kode_satuan_barang",
                    label: __("Satuan Barang"),
                    options: "Refrensi Satuan Barang"
                },
                {
                    fieldtype: "Float",
                    fieldname: "jumlah_kemasan",
                    label: __("Jumlah Kemasan")
                },
                {
                    fieldtype: "Link",
                    fieldname: "jenis_kemasan",
                    label: __("Satuan Kemasan"),
                    options: "Refrensi Jenis Kemasan"
                },
                {
                    fieldtype: "Float",
                    fieldname: "netto",
                    label: __("Netto (Kg)")
                },
                {
                    fieldtype: "Float",
                    fieldname: "volume",
                    label: __("Volume (Kg)")
                },

                // HARGA DAN NILAI
                {
                    fieldtype: "Currency",
                    fieldname: "harga_penyerahan",
                    label: __("Harga Penyerahan / Jual")
                },
                {
                    fieldtype: "Currency",
                    fieldname: "nilai_jasa",
                    label: __("Nilai Penggantian / Jasa")
                },
                {
                    fieldtype: "Currency",
                    fieldname: "diskon",
                    label: __("Diskon")
                },

                // SECTION PUNGUTAN
                {
                    fieldtype: "HTML",
                    fieldname: "section_pungutan",
                    options: `
                        <div class="barang-dialog-section">
                            <div class="barang-dialog-section-title">
                                Pungutan (Barang Tarif)
                            </div>

                            <div class="barang-dialog-card barang-card-pajak">
                                <h6>Pajak (PDRI)</h6>
                                <div class="barang-pajak-fields"></div>
                            </div>
                        </div>
                    `
                },

                // KODE PUNGUTAN
                {
                    fieldtype: "Link",
                    fieldname: "kode_pungutan",
                    label: __("Kode Pungutan"),
                    options: "Refrensi Jenis Pungutan",

                    onchange: () => {
                        const kode = dialog.get_value("kode_pungutan");
                        const defaults = this.getDefaultTarif(kode);

                        if (defaults) {
                            dialog.set_value("kode_tarif", defaults.kode_tarif);
                            dialog.set_value("tarif", defaults.tarif);
                        } else {
                            dialog.set_value("kode_tarif", "");
                            dialog.set_value("tarif", 0);
                        }
                    }
                },
                {
                    fieldtype: "Link",
                    fieldname: "kode_fasilitas",
                    label: __("Kode Fasilitas"),
                    options: "Refrensi Fasilitas Tarif"
                },
                {
                    fieldtype: "Float",
                    fieldname: "tarif_fasilitas",
                    label: __("Tarif Fasilitas")
                },

                // FIELD TERSEMBUNYI
                {
                    fieldtype: "Int",
                    fieldname: "seri_barang_tarif",
                    hidden: 1
                },
                {
                    fieldtype: "Float",
                    fieldname: "nilai_fasilitas",
                    hidden: 1
                },
                {
                    fieldtype: "Float",
                    fieldname: "nilai_bayar",
                    hidden: 1
                },
                {
                    fieldtype: "Data",
                    fieldname: "kode_satuan",
                    hidden: 1
                },
                {
                    fieldtype: "Float",
                    fieldname: "jumlah_satuan",
                    hidden: 1
                },
                {
                    fieldtype: "Link",
                    fieldname: "kode_tarif",
                    label: __("Kode Tarif"),
                    options: "Refrensi Jenis Tarif",
                    hidden: 1
                },
                {
                    fieldtype: "Float",
                    fieldname: "tarif",
                    label: __("Tarif"),
                    hidden: 1
                }
            ],

            primary_action_label: __("Simpan"),

            primary_action: () => {
                const values = dialog.get_values();

                if (!values) {
                    frappe.msgprint(__("Silakan lengkapi data Barang."));
                    return;
                }

                const nama_satuan = values.kode_satuan_barang;
                const nama_kemasan = values.jenis_kemasan;

                Promise.all([
                    frappe.db.get_value(
                        "Refrensi Satuan Barang",
                        { nama_satuan_barang: nama_satuan },
                        "name"
                    ),
                    frappe.db.get_value(
                        "Refrensi Jenis Kemasan",
                        { uraian_kemasan: nama_kemasan },
                        "name"
                    )
                ]).then(([satuan, kemasan]) => {

                    const kode_satuan = satuan.message?.name;
                    const kode_kemasan = kemasan.message?.name;

                    if (!kode_satuan || !kode_kemasan) {
                        frappe.msgprint({
                            title: __("Referensi Tidak Ditemukan"),
                            indicator: "red",
                            message: __("Kode satuan atau jenis kemasan tidak ditemukan di master.")
                        });
                        return;
                    }

                    // Ganti label dengan nama dokumen master
                    values.kode_satuan_barang = kode_satuan;
                    values.jenis_kemasan = kode_kemasan;

                    console.log("KODE LINK SEBELUM SAVE:", {
                        satuan: values.kode_satuan_barang,
                        kemasan: values.jenis_kemasan
                    });

                    this.saveBarang(frm, dialog, values, barang_row);

                }).catch(error => {
                    console.error("Gagal mengambil referensi:", error);
                    frappe.msgprint(__("Gagal mengambil data referensi satuan dan kemasan."));
                });
            }
        });


        // ISI NILAI AWAL SAAT EDIT
        if (is_edit) {
            const initial_values = {};

            const barang_fields = [
                "hscode",
                "kode_barang",
                "uraian_barang",
                "merk",
                "tipe",
                "ukuran",
                "spesifikasi_lain",
                "jumlah",
                "kode_satuan_barang",
                "jumlah_kemasan",
                "jenis_kemasan",
                "netto",
                "volume",
                "harga_penyerahan",
                "nilai_jasa",
                "diskon"
            ];

            barang_fields.forEach(fieldname => {
                initial_values[fieldname] = barang_row[fieldname];
            });

            if (tarif_existing) {
                [
                    "kode_pungutan",
                    "kode_tarif",
                    "tarif",
                    "kode_fasilitas",
                    "tarif_fasilitas",
                    "nilai_fasilitas",
                    "nilai_bayar",
                    "kode_satuan",
                    "jumlah_satuan",
                    "seri_barang_tarif"
                ].forEach(fieldname => {
                    initial_values[fieldname] = tarif_existing[fieldname];
                });
            }

            dialog.set_values(initial_values);
        }


        dialog.show();


        // PINDAHKAN FIELD KE CARD
        setTimeout(() => {
            const field_groups = {
                jenis: [
                    "hscode",
                    "kode_barang",
                    "uraian_barang",
                    "merk",
                    "tipe",
                    "ukuran",
                    "spesifikasi_lain"
                ],

                jumlah: [
                    "jumlah",
                    "kode_satuan_barang",
                    "jumlah_kemasan",
                    "jenis_kemasan",
                    "netto",
                    "volume"
                ],

                harga: [
                    "harga_penyerahan",
                    "nilai_jasa",
                    "diskon"
                ],

                pajak: [
                    "kode_pungutan",
                    "kode_fasilitas",
                    "tarif_fasilitas"
                ]
            };

            Object.keys(field_groups).forEach(group => {
                const target = group === "pajak"
                    ? dialog.$wrapper.find(".barang-pajak-fields")
                    : dialog.$wrapper.find(
                        `[data-card="${group}"] .barang-card-fields`
                    );

                field_groups[group].forEach(fieldname => {
                    const field = dialog.fields_dict[fieldname];

                    if (field && field.$wrapper) {
                        field.$wrapper.appendTo(target);
                    }
                });
            });

        }, 100);
    },


    /* =================================================
       SIMPAN BARANG DAN TARIF
    ================================================= */

    saveBarang(frm, dialog, values, barang_row) {
        console.log("SAVE BARANG - RAW VALUES:", values);

        console.log("SAVE BARANG - LINK VALUES:", {
            satuan: values.kode_satuan_barang,
            kemasan: values.jenis_kemasan
        });

        const is_edit = !!barang_row;

        const defaults = this.getDefaultTarif(values.kode_pungutan);

        // Validasi default tarif PPN / PPH
        if (defaults) {
            if (
                String(values.kode_tarif) !== defaults.kode_tarif ||
                flt(values.tarif) !== defaults.tarif
            ) {
                frappe.msgprint({
                    title: __("Validasi Tarif BC 4.0"),
                    indicator: "red",
                    message: __(
                        "Kode Tarif atau Tarif tidak sesuai dengan Kode Pungutan."
                    )
                });
                return;
            }
        }

        // Hitung nilai pungutan
        const calculation = this.calculateTarif(values);

        // Ambil atau buat Barang
        let row = barang_row;

        if (!is_edit) {
            row = frm.add_child("table_wpnz");
            row.seri_barang = (frm.doc.table_wpnz || []).length;
        }

        const barang_fields = [
            "hscode",
            "kode_barang",
            "uraian_barang",
            "merk",
            "tipe",
            "ukuran",
            "spesifikasi_lain",
            "jumlah",
            "kode_satuan_barang",
            "jumlah_kemasan",
            "jenis_kemasan",
            "netto",
            "volume",
            "harga_penyerahan",
            "nilai_jasa",
            "diskon"
        ];

        const numeric_fields = [
            "jumlah",
            "jumlah_kemasan",
            "netto",
            "volume",
            "harga_penyerahan",
            "nilai_jasa",
            "diskon"
        ];

        barang_fields.forEach(fieldname => {
            const value = values[fieldname];

            row[fieldname] = value ?? (
                numeric_fields.includes(fieldname) ? 0 : ""
            );
        });


        // =============================================
        // SIMPAN BARANG TARIF DI DALAM BARANG
        // =============================================

        // Pastikan child table pada Barang berupa array.
        if (!Array.isArray(row.table_sblq)) {
            row.table_sblq = [];
        }

        let tarif_row = row.table_sblq[0] || null;

        if (values.kode_pungutan) {

            // Buat Barang Tarif pada child table milik Barang.
            if (!tarif_row) {
                tarif_row = frappe.model.add_child(
                    row,
                    "Barang Tarif",
                    "table_sblq"
                );
            }

            tarif_row.seri_barang = cint(row.seri_barang);
            tarif_row.seri_barang_tarif = 1;

            tarif_row.kode_pungutan = values.kode_pungutan;
            tarif_row.kode_tarif = values.kode_tarif || "";
            tarif_row.tarif = flt(values.tarif);

            tarif_row.kode_fasilitas = values.kode_fasilitas || "";
            tarif_row.tarif_fasilitas = flt(values.tarif_fasilitas);

            tarif_row.nilai_fasilitas = calculation.nilai_fasilitas;
            tarif_row.nilai_bayar = calculation.nilai_bayar;

            tarif_row.kode_satuan = values.kode_satuan || "";
            tarif_row.jumlah_satuan = flt(values.jumlah_satuan);

        } else {

            // Hapus hanya Barang Tarif milik Barang ini.
            row.table_sblq = [];
        }


        // =============================================
        // REFRESH DAN TUTUP DIALOG
        // =============================================

        frm.dirty();

        frm.refresh_field("table_wpnz");

        dialog.hide();

        BarangCommon.render(frm, {
            onAdd: () => this.openDialog(frm),
            onEdit: row => this.openDialog(frm, row),
            renderTarif: name => this.renderTarif(frm, name)
        });
    },


    /* =================================================
       TAMPILKAN BARANG TARIF
    ================================================= */

    renderTarif(frm, barang_name) {
        const wrapper = frm.fields_dict.barang_tree_html.$wrapper;
        const detail = wrapper.find(".barang-detail-panel");

        const barang = (frm.doc.table_wpnz || [])
            .find(row => row.name === barang_name);

        if (!barang) return;

        // Ambil tarif langsung dari Barang yang dipilih.
        const tarif = Array.isArray(barang.table_sblq)
            ? barang.table_sblq
            : [];

        detail.html(`
            <div style="
                border:1px solid var(--border-color);
                border-radius:8px;
                padding:14px;
                background:var(--card-bg);
            ">
                <div style="
                    display:flex;
                    justify-content:space-between;
                    align-items:center;
                    margin-bottom:12px;
                ">
                    <div>
                        <strong>Barang Tarif / Fasilitas BC 4.0</strong>

                        <div class="text-muted" style="font-size:12px;">
                            ${frappe.utils.escape_html(barang.kode_barang || "")}
                            - ${frappe.utils.escape_html(barang.uraian_barang || "")}
                        </div>
                    </div>

                    <button class="btn btn-default btn-sm btn-close-tarif">
                        <i class="fa fa-times"></i> Tutup
                    </button>
                </div>

                <div class="barang-tarif-datatable"></div>
            </div>
        `);

        detail.show();

        const columns = [
            { id: "seri_barang_tarif", name: "Seri", width: 60 },
            { id: "kode_pungutan", name: "Kode Pungutan", width: 130 },
            { id: "kode_tarif", name: "Kode Tarif", width: 110 },
            { id: "tarif", name: "Tarif (%)", width: 90 },
            { id: "kode_fasilitas", name: "Kode Fasilitas", width: 140 },
            { id: "tarif_fasilitas", name: "Tarif Fasilitas (%)", width: 130 },
            { id: "nilai_bayar", name: "Nilai Bayar", width: 140 },
            { id: "nilai_fasilitas", name: "Nilai Fasilitas", width: 140 }
        ];

        const data = tarif.map(row => ({
            seri_barang_tarif: row.seri_barang_tarif || "",
            kode_pungutan: frappe.utils.escape_html(row.kode_pungutan || ""),
            kode_tarif: frappe.utils.escape_html(row.kode_tarif || ""),
            tarif: flt(row.tarif),
            kode_fasilitas: frappe.utils.escape_html(row.kode_fasilitas || ""),
            tarif_fasilitas: flt(row.tarif_fasilitas),
            nilai_bayar: flt(row.nilai_bayar),
            nilai_fasilitas: flt(row.nilai_fasilitas)
        }));

        const host = detail.find(".barang-tarif-datatable")[0];

        if (frm.barang_tarif_datatable) {
            frm.barang_tarif_datatable.destroy();
            frm.barang_tarif_datatable = null;
        }

        frm.barang_tarif_datatable = new frappe.DataTable(host, {
            columns,
            data,
            layout: "fluid",
            language: frappe.boot.lang,
            translations: frappe.utils.datatable.get_translations(),
            inlineFilters: false,
            serialNoColumn: false,
            checkboxColumn: false,
            disableReorderColumn: true,
            cellHeight: 38,
            noDataMessage: __("Belum ada Barang Tarif")
        });

        detail.off("click.bc40").on(
            "click.bc40",
            ".btn-close-tarif",
            () => {
                frm.barang_expanded_name = null;
                detail.hide().empty();

                BarangCommon.render(frm, {
                    onAdd: () => this.openDialog(frm),
                    onEdit: row => this.openDialog(frm, row),
                    renderTarif: name => this.renderTarif(frm, name)
                });
            }
        );
    }

};