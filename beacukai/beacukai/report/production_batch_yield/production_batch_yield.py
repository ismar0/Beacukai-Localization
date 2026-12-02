import frappe

MAIN_RAW_ROOTS = ("Persediaan Bahan Baku", "Barang Subcon Rawmat")
EXCLUDED_YIELD_ROOTS = ("Bahan Baku Tepung Breaded",)
AFALAN_ROOTS = ("Persediaan Afalan",)

KG_UOM_NAMES = {"kg", "kgs", "kgm", "kilogram", "kilograms"}


def execute(filters=None):
	filters = frappe._dict(filters or {})
	columns = get_columns()
	data = get_data(filters)
	# (columns, data, message, chart, summary, tree_view)
	return columns, data, None, None, None, 1


def get_columns():
	return [
		{
			"label": "Item / Role",
			"fieldname": "item_label",
			"fieldtype": "Data",
			"width": 280,
		},
		{
			"label": "Batch No",
			"fieldname": "batch_no",
			"fieldtype": "Link",
			"options": "Batch",
			"width": 165,
		},
		{
			"label": "UOM",
			"fieldname": "uom",
			"fieldtype": "Link",
			"options": "UOM",
			"width": 85,
		},
		{
			"label": "FG Qty",
			"fieldname": "fg_qty",
			"fieldtype": "Float",
			"width": 115,
		},
		{
			"label": "FG (Kg)",
			"fieldname": "fg_kg",
			"fieldtype": "Float",
			"width": 115,
		},
		{
			"label": "Yield Raw (Kg)",
			"fieldname": "raw_kg",
			"fieldtype": "Float",
			"width": 130,
		},
		{
			"label": "Afalan (Kg)",
			"fieldname": "afalan_kg",
			"fieldtype": "Float",
			"width": 120,
		},
		{
			"label": "Yield (%)",
			"fieldname": "yield_pct",
			"fieldtype": "Percent",
			"width": 110,
		},
		{
			"label": "Afalan Yield (%)",
			"fieldname": "afalan_yield_pct",
			"fieldtype": "Percent",
			"width": 125,
		},
		{
			"label": "Detail Qty",
			"fieldname": "detail_qty",
			"fieldtype": "Float",
			"width": 120,
		},
		{
			"label": "Stock Entry",
			"fieldname": "stock_entry",
			"fieldtype": "Link",
			"options": "Stock Entry",
			"width": 165,
		},
		{
			"label": "Posting Date",
			"fieldname": "posting_date",
			"fieldtype": "Date",
			"width": 110,
		},
		{
			"label": "Work Order",
			"fieldname": "work_order",
			"fieldtype": "Link",
			"options": "Work Order",
			"width": 155,
		},
	]


def get_descendant_item_groups(root_names):
	"""Ambil nama item group root beserta seluruh turunannya berdasarkan lft/rgt."""
	if not root_names:
		return set()

	roots = frappe.get_all(
		"Item Group",
		filters={"name": ["in", list(root_names)]},
		fields=["name", "lft", "rgt"],
	)
	if not roots:
		return set()

	result = set()
	for r in roots:
		if r.lft is not None and r.rgt is not None:
			children = frappe.get_all(
				"Item Group",
				filters={"lft": [">=", r.lft], "rgt": ["<=", r.rgt]},
				pluck="name",
			)
			result.update(children)
		else:
			result.add(r.name)
	return result


def get_bundle_batches(bundle_names):
	if not bundle_names:
		return {}
	placeholders = ", ".join(["%s"] * len(bundle_names))
	rows = frappe.db.sql(
		f"""
		SELECT parent, batch_no, qty
		FROM `tabSerial and Batch Entry`
		WHERE parent IN ({placeholders})
			AND COALESCE(batch_no, '') != ''
		""",
		tuple(bundle_names),
		as_dict=True,
	)
	mapping = {}
	for r in rows:
		mapping.setdefault(r.parent, []).append((r.batch_no, abs(float(r.qty or 0))))
	return mapping


def get_kg_conversion_map(item_codes):
	"""Ambil conversion_factor menuju Kg per item_code dari tabUOM Conversion Detail."""
	if not item_codes:
		return {}

	placeholders = ", ".join(["%s"] * len(item_codes))
	rows = frappe.db.sql(
		f"""
		SELECT parent AS item_code, uom, conversion_factor
		FROM `tabUOM Conversion Detail`
		WHERE parent IN ({placeholders})
			AND LOWER(uom) IN ('kg', 'kgs', 'kgm', 'kilogram', 'kilograms')
			AND COALESCE(conversion_factor, 0) > 0
		""",
		tuple(item_codes),
		as_dict=True,
	)

	conv_map = {}
	for r in rows:
		if r.item_code not in conv_map:
			conv_map[r.item_code] = float(r.conversion_factor)
	return conv_map


def to_kg(qty, uom, item_code, kg_conv_map):
	"""Konversi qty pada satuan uom ke Kg jika uom sudah Kg atau item punya konversi Kg."""
	q = float(qty or 0.0)
	if not q:
		return 0.0

	uom_clean = (uom or "").strip().lower()
	if uom_clean in KG_UOM_NAMES:
		return q

	factor = kg_conv_map.get(item_code)
	if factor:
		return q * float(factor)

	return 0.0


def get_data(filters):
	raw_yield_groups = (
		get_descendant_item_groups(MAIN_RAW_ROOTS)
		- get_descendant_item_groups(EXCLUDED_YIELD_ROOTS)
	)
	afalan_groups = get_descendant_item_groups(AFALAN_ROOTS)

	conditions = ["se.docstatus = 1", "se.purpose = 'Manufacture'"]
	params = {}

	if filters.get("from_date"):
		conditions.append("se.posting_date >= %(from_date)s")
		params["from_date"] = filters["from_date"]
	if filters.get("to_date"):
		conditions.append("se.posting_date <= %(to_date)s")
		params["to_date"] = filters["to_date"]
	if filters.get("work_order"):
		conditions.append("se.work_order = %(work_order)s")
		params["work_order"] = filters["work_order"]

	where_sql = " AND ".join(conditions)

	rows = frappe.db.sql(
		f"""
		SELECT
			se.name AS stock_entry,
			se.posting_date,
			se.work_order,
			sed.item_code,
			COALESCE(sed.item_name, i.item_name) AS item_name,
			i.item_group,
			COALESCE(sed.stock_uom, sed.uom, i.stock_uom) AS uom,
			sed.s_warehouse,
			sed.t_warehouse,
			sed.is_finished_item,
			sed.is_scrap_item,
			sed.batch_no,
			sed.serial_and_batch_bundle,
			COALESCE(NULLIF(sed.transfer_qty, 0), sed.qty, 0) AS qty
		FROM `tabStock Entry Detail` sed
		INNER JOIN `tabStock Entry` se ON se.name = sed.parent
		LEFT JOIN `tabItem` i ON i.name = sed.item_code
		WHERE {where_sql}
		ORDER BY se.posting_date DESC, se.name DESC, sed.idx ASC
		""",
		params,
		as_dict=True,
	)

	item_codes = {r.item_code for r in rows if r.item_code}
	kg_conv_map = get_kg_conversion_map(item_codes)

	bundle_ids = {r.serial_and_batch_bundle for r in rows if r.serial_and_batch_bundle}
	bundle_map = get_bundle_batches(bundle_ids)

	by_se = {}
	for r in rows:
		by_se.setdefault(r.stock_entry, {"fg": [], "all_raw": [], "all_afalan": []})
		qty = float(r.qty or 0.0)

		if r.is_finished_item and r.t_warehouse:
			if r.batch_no:
				by_se[r.stock_entry]["fg"].append((r, r.batch_no, qty))
			elif r.serial_and_batch_bundle and r.serial_and_batch_bundle in bundle_map:
				for b_no, b_qty in bundle_map[r.serial_and_batch_bundle]:
					by_se[r.stock_entry]["fg"].append((r, b_no, b_qty))
			else:
				by_se[r.stock_entry]["fg"].append((r, "NO-BATCH", qty))
		elif not r.is_finished_item:
			if r.s_warehouse and not r.is_scrap_item:
				by_se[r.stock_entry]["all_raw"].append((r, qty))
			elif r.is_scrap_item or (r.item_group in afalan_groups and r.t_warehouse):
				by_se[r.stock_entry]["all_afalan"].append((r, qty))

	masters = {}

	for se_name, bucket in by_se.items():
		fg_list = bucket["fg"]
		if not fg_list:
			continue

		total_fg_in_se = sum(item[2] for item in fg_list) or 1.0

		se_yield_raw_kg = sum(
			to_kg(q, r.uom, r.item_code, kg_conv_map)
			for r, q in bucket["all_raw"]
			if r.item_group in raw_yield_groups
		)
		se_afalan_kg = sum(
			to_kg(q, r.uom, r.item_code, kg_conv_map)
			for r, q in bucket["all_afalan"]
			if r.item_group in afalan_groups
		)

		for fg_row, fg_batch, fg_qty in fg_list:
			if filters.get("fg_item") and fg_row.item_code != filters["fg_item"]:
				continue
			if filters.get("batch_no") and fg_batch != filters["batch_no"]:
				continue

			share = (fg_qty / total_fg_in_se) if len(fg_list) > 1 else 1.0
			fg_kg = to_kg(fg_qty, fg_row.uom, fg_row.item_code, kg_conv_map)

			m_key = (fg_row.item_code, fg_batch)
			if m_key not in masters:
				masters[m_key] = {
					"item_code": fg_row.item_code,
					"item_name": fg_row.item_name or fg_row.item_code,
					"batch_no": fg_batch,
					"uom": fg_row.uom or "",
					"fg_qty": 0.0,
					"fg_kg": 0.0,
					"raw_kg": 0.0,
					"afalan_kg": 0.0,
					"details": [],
				}

			masters[m_key]["fg_qty"] += fg_qty
			masters[m_key]["fg_kg"] += fg_kg
			masters[m_key]["raw_kg"] += se_yield_raw_kg * share
			masters[m_key]["afalan_kg"] += se_afalan_kg * share

			for rm_row, rm_qty in bucket["all_raw"]:
				masters[m_key]["details"].append(
					{
						"item_label": f"RAW | {rm_row.item_code} - {rm_row.item_name or rm_row.item_code}",
						"batch_no": rm_row.batch_no or "",
						"uom": rm_row.uom or "",
						"detail_qty": rm_qty * share,
						"stock_entry": se_name,
						"posting_date": fg_row.posting_date,
						"work_order": fg_row.work_order,
					}
				)

			for af_row, af_qty in bucket["all_afalan"]:
				masters[m_key]["details"].append(
					{
						"item_label": f"AFALAN | {af_row.item_code} - {af_row.item_name or af_row.item_code}",
						"batch_no": af_row.batch_no or "",
						"uom": af_row.uom or "",
						"detail_qty": af_qty * share,
						"stock_entry": se_name,
						"posting_date": fg_row.posting_date,
						"work_order": fg_row.work_order,
					}
				)

	output = []
	for m in masters.values():
		raw_kg = m["raw_kg"]
		fg_kg = m["fg_kg"]
		af_kg = m["afalan_kg"]

		yield_pct = (fg_kg / raw_kg * 100.0) if raw_kg else 0.0
		afalan_yield_pct = (af_kg / raw_kg * 100.0) if raw_kg else 0.0

		output.append(
			{
				"item_label": f"{m['item_code']} - {m['item_name']}",
				"batch_no": m["batch_no"],
				"uom": m["uom"],
				"fg_qty": m["fg_qty"],
				"fg_kg": fg_kg,
				"raw_kg": raw_kg,
				"afalan_kg": af_kg,
				"yield_pct": yield_pct,
				"afalan_yield_pct": afalan_yield_pct,
				"detail_qty": None,
				"stock_entry": None,
				"posting_date": None,
				"work_order": None,
				"indent": 0,
			}
		)

		for d in m["details"]:
			output.append(
				{
					"item_label": d["item_label"],
					"batch_no": d["batch_no"],
					"uom": d["uom"],
					"fg_qty": None,
					"fg_kg": None,
					"raw_kg": None,
					"afalan_kg": None,
					"yield_pct": None,
					"afalan_yield_pct": None,
					"detail_qty": d["detail_qty"],
					"stock_entry": d["stock_entry"],
					"posting_date": d["posting_date"],
					"work_order": d["work_order"],
					"indent": 1,
				}
			)

	return output