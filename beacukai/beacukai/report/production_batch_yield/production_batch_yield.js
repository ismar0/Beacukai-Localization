// Copyright (c) 2026, Frappe Technologies Pvt. Ltd. and contributors
// For license information, please see license.txt

const AVAILABLE_COLUMNS = [
	"item_label",
	"batch_no",
	"uom",
	"fg_qty",
	"fg_kg",
	"raw_kg",
	"afalan_kg",
	"yield_pct",
	"afalan_yield_pct",
	"kg_conv_status",
	"detail_qty",
	"stock_entry",
	"posting_date",
	"work_order",
];

frappe.query_reports["Production Batch Yield"] = {
	filters: [
		{
			fieldname: "from_date",
			label: __("From Date"),
			fieldtype: "Date",
			default: frappe.datetime.add_days(frappe.datetime.get_today(), -30),
			reqd: 1,
		},
		{
			fieldname: "to_date",
			label: __("To Date"),
			fieldtype: "Date",
			default: frappe.datetime.get_today(),
			reqd: 1,
		},
		{
			fieldname: "fg_item",
			label: __("FG Item"),
			fieldtype: "Link",
			options: "Item",
		},
		{
			fieldname: "batch_no",
			label: __("Batch No"),
			fieldtype: "Link",
			options: "Batch",
		},
		{
			fieldname: "work_order",
			label: __("Work Order"),
			fieldtype: "Link",
			options: "Work Order",
		},
		{
			fieldname: "columns",
			label: __("Select Columns"),
			fieldtype: "MultiSelectList",
			get_data: function (txt) {
				const query = (txt || "").toLowerCase();
				return AVAILABLE_COLUMNS
					.filter((col) => col.toLowerCase().includes(query))
					.map((col) => ({
						value: col,
						description: col,
					}));
			},
		},
	],

	onload: function (report) {
		$(window).on("resize.production_batch_yield", function () {
			if (report.datatable) {
				report.datatable.refresh(report.data, report.columns);
			}
		});
	},

	after_datatable_render: function (datatable) {
		if (!datatable) return;
		// Pastikan lebar kolom dan tata letak selaras setelah render ulang
		setTimeout(() => {
			if (datatable.refresh) {
				datatable.refresh();
			}
		}, 50);
	},
};