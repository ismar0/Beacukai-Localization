console.log("BEACUKAI BARANG.JS LOADED");

frappe.ui.form.on("Dokumen Pabean", {
    refresh(frm) {
        render_barang_tree(frm);
    }
});

function render_barang_tree(frm) {
    const html_field = frm.fields_dict.barang_tree_html;
    const table_field = frm.fields_dict.table_wpnz;

    if (!html_field || !table_field) {
        console.error("Field barang_tree_html atau table_wpnz tidak ditemukan");
        return;
    }

    // Sembunyikan Child Table bawaan
    table_field.$wrapper.hide();

    // Buat UI
    html_field.$wrapper.html(`
        <div class="barang-tree-container">
            <div style="
                display:flex;
                justify-content:flex-end;
                margin-bottom:12px;
            ">
                <button class="btn btn-primary btn-sm btn-add-barang">
                    <i class="fa fa-plus"></i> Tambah Barang
                </button>
            </div>

            <div class="barang-tree-list">
                <div class="text-muted text-center" style="padding:20px;">
                    Belum ada data barang.
                </div>
            </div>
        </div>
    `);

    // Tombol Tambah Barang
    html_field.$wrapper
        .find(".btn-add-barang")
        .on("click", function() {
            frappe.msgprint("Tombol Tambah Barang berhasil diklik.");
        });
}