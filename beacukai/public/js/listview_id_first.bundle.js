(() => {
	// Isi array ini jika hanya ingin berlaku di DocType tertentu.
	// Biarkan kosong [] jika ingin berlaku GLOBAL di semua DocType.
	const TARGET_DOCTYPES = [
		// "Customer",
		"Supplier",
		"Sales Order",
		"Purchase Receipt",
		"Purchase Invoice",
		"Stock Entry",
		"Work Order",
        "Item",
		// "Item",
	];

	// Jika mode global aktif (TARGET_DOCTYPES kosong), DocType di sini akan dilewati
	const EXCLUDE_DOCTYPES = ["ToDo", "Comment", "Communication", "Activity Log"];

	function patch_list_view() {
		if (
			!frappe.views ||
			!frappe.views.ListView ||
			frappe.views.ListView.prototype._mmp_id_first_patched
		) {
			return;
		}
		frappe.views.ListView.prototype._mmp_id_first_patched = true;

		const orig_setup_columns = frappe.views.ListView.prototype.setup_columns;

		frappe.views.ListView.prototype.setup_columns = function () {
			orig_setup_columns.apply(this, arguments);

			if (TARGET_DOCTYPES.length > 0 && !TARGET_DOCTYPES.includes(this.doctype)) {
				return;
			}
			if (TARGET_DOCTYPES.length === 0 && EXCLUDE_DOCTYPES.includes(this.doctype)) {
				return;
			}
			if (!this.columns || !this.columns.length) return;

			const first_col = this.columns[0];
			// Jika kolom pertama memang sudah ID (name), lewati
			if (!first_col || !first_col.df || first_col.df.fieldname === "name") {
				return;
			}

			const original_title_df = first_col.df;

			// 1. Hapus kolom ID bawaan di ujung kanan agar tidak duplikat
			// this.columns = this.columns.filter(
			// 	(col) => !(col.type === "Field" && col.df && col.df.fieldname === "name")
			// );
			this.columns = this.columns.filter(
				(col) => !(col.df && col.df.fieldname === "name")
			);

			// 2. Jadikan ID (name) sebagai kolom pertama (Subject)
			this.columns[0] = {
				type: "Subject",
				df: {
					label: __("ID"),
					fieldname: "name",
				},
			};

			// 3. Geser Title Field lama (misal Customer Name / Item Name) ke kolom ke-2
			const already_exists = this.columns.some(
				(col) => col.df && col.df.fieldname === original_title_df.fieldname
			);
			if (!already_exists) {
				this.columns.splice(1, 0, {
					type: "Field",
					df: original_title_df,
				});
			}
		};

		// Antisipasi jika user melakukan hard refresh langsung di halaman List
		if (window.cur_list && cur_list.setup_columns) {
			cur_list.setup_columns();
			cur_list.render_header(true);
			cur_list.render();
		}
	}

	// Frappe v16 memuat list.bundle.js secara terpisah (lazy load)
	$(document).ready(() => {
		if (frappe.views && frappe.views.ListView) {
			patch_list_view();
		} else {
			frappe.require("list.bundle.js", () => {
				patch_list_view();
			});
		}
	});
})();