
console.log("BEACUKAI BARANG DISPATCHER LOADED");

/* =====================================================
   FORM EVENT
===================================================== */

frappe.ui.form.on("Dokumen Pabean", {

    refresh(frm) {
        dispatch_barang(frm);
    },

    bctype(frm) {
        dispatch_barang(frm);
    }

});


/* =====================================================
   BC TYPE DISPATCHER
===================================================== */

function dispatch_barang(frm) {

    const bc_type = String(frm.doc.bctype || "");

    console.log("BARANG DISPATCHER - BC TYPE:", bc_type);

    // Reset jika BC Type berubah
    if (
        frm._barang_bc_type &&
        frm._barang_bc_type !== bc_type &&
        window.BarangCommon
    ) {
        BarangCommon.reset(frm);
    }

    frm._barang_bc_type = bc_type;

    // BC 40
    if (bc_type === "40") {

        if (!window.BarangCommon) {
            console.error("BarangCommon tidak ditemukan");
            return;
        }

        if (!window.BC40) {
            console.error("Modul BC40 tidak ditemukan");
            return;
        }

        // Dokumen baru belum memiliki tarif tersimpan
        if (frm.is_new()) {
            BC40.init(frm);
            return;
        }

        // Data tarif sudah pernah dimuat
        if (frm._barang_tarif_loaded_for === frm.doc.name) {
            BC40.init(frm);
            return;
        }

        // Hindari pemanggilan API berulang
        if (frm._barang_tarif_loading) {
            return;
        }


        const requested_docname = frm.doc.name;

        frm._barang_tarif_loading = true;

        frappe.call({
            method: "beacukai.beacukai.doctype.dokumen_pabean.dokumen_pabean.get_barang_tarif",
            args: {
                parent: requested_docname
            }
        }).then(r => {

            // Pastikan dokumen belum berganti
            if (frm.doc.name !== requested_docname) {
                frm._barang_tarif_loading = false;
                return;
            }

            const tarif_map = r.message || {};

            (frm.doc.table_wpnz || []).forEach(barang => {

                const tarif_rows = tarif_map[barang.name] || [];

                barang.table_sblq = tarif_rows.map(tarif => ({
                    ...tarif,
                    doctype: "Barang Tarif",
                    parent: barang.name,
                    parenttype: "Barang",
                    parentfield: "table_sblq"
                }));

            });

            frm._barang_tarif_loaded_for = requested_docname;

            console.log(
                "BARANG TARIF LOADED:",
                frm.doc.table_wpnz
            );

            frm._barang_tarif_loading = false;

            if (String(frm.doc.bctype || "") === "40") {
                BC40.init(frm);
            }

        }, error => {

            frm._barang_tarif_loading = false;

            console.error("GAGAL MEMUAT BARANG TARIF:", error);

            frappe.msgprint({
                title: "Gagal Memuat Tarif",
                message: "Data Barang Tarif gagal dibaca dari server.",
                indicator: "red"
            });

        });


        return;
    }

    // BC lainnya belum tersedia
    if (window.BarangCommon) {
        BarangCommon.reset(frm);
    }

    console.log(
        "Modul Barang untuk BC Type " +
        bc_type +
        " belum tersedia."
    );

}
