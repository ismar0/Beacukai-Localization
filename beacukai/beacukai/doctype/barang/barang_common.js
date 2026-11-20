
/* =====================================================
   BEACUKAI - BARANG COMMON
   Komponen umum untuk seluruh jenis BC
===================================================== */

window.BarangCommon = {

    init(frm, handlers = {}) {
        const html_field = frm.fields_dict.barang_tree_html;
        const table_field = frm.fields_dict.table_wpnz;

        if (!html_field || !table_field) return;

        table_field.$wrapper.hide();

        const wrapper = html_field.$wrapper;

        this.load_style();

        if (!wrapper.find(".barang-container").length) {
            wrapper.html(`
                <div class="barang-container">

                    <div class="barang-toolbar">
                        <div class="barang-search-area">
                            <input type="text"
                                class="form-control barang-search"
                                placeholder="Cari Barang...">
                        </div>

                        <div class="barang-toolbar-right">
                            <select class="form-control barang-page-size">
                                <option value="10">10 baris</option>
                                <option value="25">25 baris</option>
                                <option value="50">50 baris</option>
                                <option value="100">100 baris</option>
                            </select>

                            <button class="btn btn-primary btn-add-barang">
                                <i class="fa fa-plus"></i> Tambah Barang
                            </button>
                        </div>
                    </div>

                    <div class="barang-table-scroll">
                        <div class="barang-datatable"></div>
                    </div>

                    <div class="barang-pagination">
                        <div class="barang-page-info"></div>

                        <div class="barang-page-buttons">
                            <button class="btn btn-default btn-sm barang-prev">
                                <i class="fa fa-chevron-left"></i>
                            </button>

                            <span class="barang-page-number"></span>

                            <button class="btn btn-default btn-sm barang-next">
                                <i class="fa fa-chevron-right"></i>
                            </button>
                        </div>
                    </div>

                    <div class="barang-detail-panel"
                        style="display:none; margin-top:14px;">
                    </div>

                </div>
            `);
        }

        // State tabel
        frm.barang_table_state = Object.assign({
            page: 1,
            page_size: 10,
            search: "",
            kode: "",
            uraian: "",
            merk: "",
            jumlah: "",
            satuan: "",
            netto: "",
            sort_field: "seri_barang",
            sort_direction: "asc"
        }, frm.barang_table_state || {});

        this.bind_events(frm, handlers);
        this.render(frm, handlers);
    },


    /* =====================================================
       CSS
    ===================================================== */

    load_style() {
        if (document.getElementById("barang-common-style")) return;

        const css = `
            .barang-toolbar {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 12px;
                margin-bottom: 10px;
                flex-wrap: wrap;
            }

            .barang-search-area {
                flex: 1;
                min-width: 180px;
                max-width: 350px;
            }

            .barang-toolbar-right {
                display: flex;
                gap: 8px;
                align-items: center;
            }

            .barang-page-size {
                width: 110px;
            }

            .barang-table-scroll {
                width: 100%;
                overflow: hidden;
                overflow-y: auto;
                max-height: 520px;
                border: 1px solid var(--border-color);
                border-radius: 8px;
            }

            .barang-table-scroll .datatable {
                width: 100%;
                min-width: 0;
            }

            .barang-pagination {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 10px;
                margin-top: 12px;
                flex-wrap: wrap;
            }

            .barang-page-buttons {
                display: flex;
                align-items: center;
                gap: 10px;
            }

            .barang-page-number {
                font-weight: 600;
                min-width: 65px;
                text-align: center;
            }

            .barang-search,
            .barang-filter-row .form-control {
                background: var(--control-bg);
                border: 1px solid var(--border-color);
            }

            /* Frozen kolom Aksi di sebelah kanan */
            .barang-table-scroll .dt-cell--sticky.dt-cell--col-7 {
                left: auto !important;
                right: 0 !important;
                z-index: 3 !important;
                background: #fff !important;
                box-shadow: -4px 0 6px -4px rgba(15, 23, 42, 0.25);
            }

            /* Header kolom Aksi */
            .barang-table-scroll .dt-cell--sticky-top.dt-cell--col-7 {
                left: auto !important;
                right: 0 !important;
                z-index: 5 !important;
                background: #f5f7fa !important;
            }

            /* Baris filter di dalam header DataTable */
            .barang-column-filter-row {
                display: flex;
                width: max-content;
                min-width: 100%;
                height: 38px;
                background: #fff;
                border-bottom: 1px solid var(--border-color);
            }

            .barang-column-filter-row .barang-filter-cell {
                display: flex;
                align-items: center;
                padding: 4px 6px;
                border-right: 1px solid var(--border-color);
                background: #fff;
                overflow: hidden;
            }

            .barang-column-filter-row .barang-column-filter {
                width: 100%;
                min-width: 0;
                height: 27px;
                padding: 3px 6px;
                font-size: 11px;
                background: var(--control-bg);
                border: 1px solid var(--border-color);
                border-radius: 4px;
            }

            .barang-column-filter-row .barang-filter-cell-aksi {
                position: sticky;
                right: 0;
                z-index: 6;
                background: #fff !important;
                box-shadow: -4px 0 6px -4px rgba(15, 23, 42, 0.25);
            }

            @media(max-width: 767px) {
                .barang-filter-row {
                    grid-template-columns: 1fr;
                }

                .barang-toolbar {
                    align-items: stretch;
                }

                .barang-toolbar-right {
                    justify-content: space-between;
                }
            }
        `;

        $("<style>", {
            id: "barang-common-style",
            text: css
        }).appendTo("head");
    },


    /* =====================================================
       FILTER DAN SORT
    ===================================================== */

    get_filtered_data(frm) {
        const state = frm.barang_table_state;
        let rows = [...(frm.doc.table_wpnz || [])];

        const contains = (value, search) => {
            return String(value || "")
                .toLowerCase()
                .includes(String(search || "").toLowerCase());
        };

        rows = rows.filter(row => {
            const global_match =
                !state.search ||
                contains(row.kode_barang, state.search) ||
                contains(row.uraian_barang, state.search) ||
                contains(row.merk, state.search) ||
                contains(row.hscode, state.search);

            const kode_match = contains(row.kode_barang, state.kode);
            const uraian_match = contains(row.uraian_barang, state.uraian);
            const merk_match = contains(row.merk, state.merk);
            const jumlah_match = contains(row.jumlah, state.jumlah);
            const satuan_match = contains(row.kode_satuan_barang, state.satuan);
            const netto_match = contains(row.netto, state.netto);

            return global_match &&
                kode_match &&
                uraian_match &&
                merk_match &&
                jumlah_match &&
                satuan_match &&
                netto_match;
        });

        rows.sort((a, b) => {
            const field = state.sort_field;
            let av = a[field] ?? "";
            let bv = b[field] ?? "";

            if (typeof av === "number" && typeof bv === "number") {
                return state.sort_direction === "asc"
                    ? av - bv
                    : bv - av;
            }

            av = String(av).toLowerCase();
            bv = String(bv).toLowerCase();

            const result = av.localeCompare(bv, undefined, {
                numeric: true
            });

            return state.sort_direction === "asc"
                ? result
                : -result;
        });

        return rows;
    },


    /* =====================================================
       RENDER DATATABLE
    ===================================================== */

    render(frm, handlers = {}) {
        const wrapper = frm.fields_dict.barang_tree_html.$wrapper;
        const state = frm.barang_table_state;

        const host = wrapper.find(".barang-datatable")[0];

        if (!host) return;

        const filtered = this.get_filtered_data(frm);

        const total = filtered.length;
        const total_pages = Math.max(
            1,
            Math.ceil(total / state.page_size)
        );

        state.page = Math.min(state.page, total_pages);

        const start = (state.page - 1) * state.page_size;
        const page_rows = filtered.slice(
            start,
            start + state.page_size
        );

        const columns = [
            {
                id: "tree_key",
                name: "Seri",
                width: 95,
                sortable: false,
                editable: false,
                format: value => {
                    const [name, seri] = JSON.parse(value);
                    const expanded = frm.barang_expanded_name === name;
                    const safe_name = frappe.utils.escape_html(name);

                    return `
                        <div style="display:flex;align-items:center;gap:8px;">
                            <button class="btn btn-default btn-xs btn-expand-barang"
                                data-name="${safe_name}"
                                style="width:25px;height:25px;padding:0;font-weight:bold;">
                                ${expanded ? "−" : "+"}
                            </button>
                            <span>${frappe.utils.escape_html(String(seri))}</span>
                        </div>
                    `;
                }
            },
            {
                id: "kode_barang",
                name: "Kode Barang",
                width: 150
            },
            {
                id: "uraian_barang",
                name: "Uraian Barang",
                width: 280
            },
            {
                id: "merk",
                name: "Merk",
                width: 120
            },
            {
                id: "jumlah",
                name: "Jumlah",
                width: 100
            },
            {
                id: "satuan",
                name: "Satuan",
                width: 100
            },
            {
                id: "netto",
                name: "Netto",
                width: 100
            },
            {
                id: "aksi",
                name: "Aksi",
                width: 150,
                sticky: true,
                editable: false,
                sortable: false,
                resizable: false,
                format: (value, row) => {
                    const name = frappe.utils.escape_html(value || "");

                    return `
                            <div style="display:flex;gap:8px;white-space:nowrap;">
                                <button class="btn btn-default btn-xs btn-edit-barang" data-name="${name}">
                                    <i class="fa fa-pencil"></i> Edit
                                </button>
                                <button class="btn btn-danger btn-xs btn-delete-barang" data-name="${name}">
                                    <i class="fa fa-trash"></i> Hapus
                                </button>
                            </div>
                        `;
                }
            }
        ];

        const data = page_rows.map(row => ({
            tree_key: JSON.stringify([
                row.name,
                row.seri_barang || ""
            ]),
            kode_barang: frappe.utils.escape_html(row.kode_barang || ""),
            uraian_barang: frappe.utils.escape_html(row.uraian_barang || ""),
            merk: frappe.utils.escape_html(row.merk || ""),
            jumlah: row.jumlah || 0,
            satuan: frappe.utils.escape_html(row.kode_satuan_barang || ""),
            netto: row.netto || 0,
            aksi: row.name
        }));

        if (!frm.barang_datatable) {
            frm.barang_datatable = new frappe.DataTable(host, {
                columns,
                data,
                layout: "fixed",
                language: frappe.boot.lang,
                translations: frappe.utils.datatable.get_translations(),
                inlineFilters: false,
                serialNoColumn: false,
                checkboxColumn: false,
                disableReorderColumn: true,
                cellHeight: 42,
                noDataMessage: __("Belum ada data Barang")
            });
        } else {
            frm.barang_datatable.refresh(data, columns);
        }

        // Jalankan pada pembuatan pertama maupun refresh
        this.setup_aksi_resize(frm);

        // Pasang filter dan atur posisi Aksi setelah DOM DataTable selesai
        requestAnimationFrame(() => {
            if (!frm.barang_datatable) return;

            this.render_column_filters(frm);

            if (!frm.barang_resize_observer) {
                this.setup_aksi_resize(frm);
            }

            const scrollLeft =
                frm.barang_datatable.style.bodyScrollable?.scrollLeft || 0;

            this.fix_aksi_header(frm, scrollLeft);
            this.fix_aksi_filter_header(frm, scrollLeft);

            if (frm.barang_apply_aksi_resize) {
                frm.barang_apply_aksi_resize();
            }
        });

        wrapper.find(".barang-page-info").text(
            total
                ? `Menampilkan ${start + 1}-${Math.min(start + state.page_size, total)} dari ${total} Barang`
                : "Tidak ada data Barang"
        );

        wrapper.find(".barang-page-number").text(
            `${state.page} / ${total_pages}`
        );

        wrapper.find(".barang-prev").prop("disabled", state.page <= 1);
        wrapper.find(".barang-next").prop("disabled", state.page >= total_pages);

        wrapper.find(".barang-page-size").val(String(state.page_size));
    },

    /* =====================================================
       RENDER COLUMN
    ===================================================== */

    render_column_filters(frm) {
        const dt = frm.barang_datatable;
        if (!dt) return;

        const header = dt.style.header;
        if (!header) return;

        const headerRow = header.querySelector(".dt-row-header");
        if (!headerRow) return;

        // Hindari membuat baris filter berulang
        let filterRow = header.querySelector(".barang-column-filter-row");

        if (filterRow) {
            filterRow.remove();
        }

        const columns = [
            { index: 0, key: null, width: 95 },
            { index: 1, key: "kode", width: 150, placeholder: "Kode..." },
            { index: 2, key: "uraian", width: 280, placeholder: "Uraian..." },
            { index: 3, key: "merk", width: 120, placeholder: "Merk..." },
            { index: 4, key: "jumlah", width: 100, placeholder: "Jumlah..." },
            { index: 5, key: "satuan", width: 100, placeholder: "Satuan..." },
            { index: 6, key: "netto", width: 100, placeholder: "Netto..." },
            { index: 7, key: null, width: 150 }
        ];

        filterRow = document.createElement("div");
        filterRow.className = "dt-row barang-column-filter-row";

        columns.forEach(column => {
            const cell = document.createElement("div");

            cell.className =
                `dt-cell dt-cell--col-${column.index} barang-filter-cell`;

            cell.dataset.colIndex = column.index;

            cell.style.width = `${column.width}px`;
            cell.style.flex = `0 0 ${column.width}px`;
            cell.style.boxSizing = "border-box";

            if (column.key) {
                const input = document.createElement("input");

                input.type = "text";
                input.className = "form-control barang-column-filter";
                input.dataset.filter = column.key;
                input.placeholder = column.placeholder;
                input.value = frm.barang_table_state[column.key] || "";

                cell.appendChild(input);
            }

            if (column.index === 7) {
                cell.classList.add("barang-filter-cell-aksi");
                cell.classList.add("dt-cell--sticky");
            }

            filterRow.appendChild(cell);
        });

        headerRow.parentElement.appendChild(filterRow);

        this.fix_aksi_filter_header(
            frm,
            dt.style.bodyScrollable?.scrollLeft || 0
        );
    },


    /* =====================================================
       EVENT HANDLERS
    ===================================================== */

    bind_events(frm, handlers = {}) {
        const wrapper = frm.fields_dict.barang_tree_html.$wrapper;

        wrapper.off(".barangCommon");

        wrapper.on(
            "input.barangCommon",
            ".barang-column-filter",
            function () {
                const key = this.dataset.filter;
                const value = this.value;
                const cursor = this.selectionStart;

                frm.barang_table_state[key] = value;
                frm.barang_table_state.page = 1;

                BarangCommon.render(frm, handlers);

                requestAnimationFrame(() => {
                    const input = wrapper.find(
                        `.barang-column-filter[data-filter="${key}"]`
                    )[0];

                    if (input) {
                        input.focus();
                        input.setSelectionRange(cursor, cursor);
                    }
                });
            }
        );

        wrapper.on("input.barangCommon", ".barang-search", function () {
            frm.barang_table_state.search = $(this).val();
            frm.barang_table_state.page = 1;
            BarangCommon.render(frm, handlers);
        });

        wrapper.on("change.barangCommon", ".barang-page-size", function () {
            frm.barang_table_state.page_size = Number($(this).val());
            frm.barang_table_state.page = 1;
            BarangCommon.render(frm, handlers);
        });

        wrapper.on("click.barangCommon", ".barang-prev", function () {
            frm.barang_table_state.page--;
            BarangCommon.render(frm, handlers);
        });

        wrapper.on("click.barangCommon", ".barang-next", function () {
            frm.barang_table_state.page++;
            BarangCommon.render(frm, handlers);
        });

        wrapper.on("click.barangCommon", ".btn-add-barang", function () {
            if (handlers.onAdd) handlers.onAdd();
        });

        wrapper.on("click.barangCommon", ".btn-edit-barang", function () {
            const name = $(this).attr("data-name");
            const row = (frm.doc.table_wpnz || []).find(d => d.name === name);

            if (row && handlers.onEdit) handlers.onEdit(row);
        });

        wrapper.on("click.barangCommon", ".btn-delete-barang", function () {
            const name = $(this).attr("data-name");
            const row = (frm.doc.table_wpnz || []).find(d => d.name === name);

            if (!row) return;

            frappe.confirm(
                __("Hapus Barang Seri {0} beserta data tarifnya?", [
                    row.seri_barang
                ]),
                () => {
                    frm.doc.table_wpnz = (frm.doc.table_wpnz || [])
                        .filter(d => d.name !== name);

                    frm.doc.table_wpnz.forEach((item, index) => {
                        item.seri_barang = index + 1;
                    });

                    // Hapus tarif Barang yang dihapus
                    frm.doc.table_sblq = (frm.doc.table_sblq || [])
                        .filter(d => cint(d.seri_barang) !== cint(row.seri_barang));

                    // Sesuaikan nomor seri tarif yang tersisa
                    frm.doc.table_sblq.forEach(tarif => {
                        if (cint(tarif.seri_barang) > cint(row.seri_barang)) {
                            tarif.seri_barang -= 1;
                        }
                    });

                    frm.barang_expanded_name = null;

                    frm.dirty();
                    frm.refresh_field("table_wpnz");
                    frm.refresh_field("table_sblq");

                    BarangCommon.render(frm, handlers);
                }
            );
        });

        wrapper.on("click.barangCommon", ".btn-expand-barang", function () {
            const name = $(this).attr("data-name");

            if (frm.barang_expanded_name === name) {
                frm.barang_expanded_name = null;
                wrapper.find(".barang-detail-panel").hide().empty();
            } else {
                frm.barang_expanded_name = name;

                if (handlers.renderTarif) {
                    handlers.renderTarif(name);
                }
            }

            BarangCommon.render(frm, handlers);
        });
    },

    /* =====================================================
   FROZEN AKSI - RESPONSIVE
===================================================== */

    /* =====================================================
   FROZEN AKSI - RESPONSIVE
===================================================== */

    setup_aksi_resize(frm) {
        const dt = frm.barang_datatable;
        if (!dt) return;

        if (frm.barang_resize_observer) {
            frm.barang_resize_observer.disconnect();
        }

        const outer = dt.wrapper.closest(".barang-table-scroll");
        if (!outer) return;

        const apply = () => {
            requestAnimationFrame(() => {
                const current = frm.barang_datatable;
                if (!current) return;

                current.setDimensions();

                requestAnimationFrame(() => {
                    const cells = current.wrapper.querySelectorAll(
                        ".dt-cell--col-7"
                    );

                    cells.forEach(cell => {
                        cell.style.setProperty("left", "auto", "important");
                        cell.style.setProperty("right", "0px", "important");
                    });
                });
            });
        };

        frm.barang_resize_observer = new ResizeObserver(apply);
        frm.barang_resize_observer.observe(outer);

        const scrollable = dt.style.bodyScrollable;

        if (frm.barang_aksi_scroll_handler && frm.barang_aksi_scrollable) {
            frm.barang_aksi_scrollable.removeEventListener(
                "scroll",
                frm.barang_aksi_scroll_handler
            );
        }

        frm.barang_aksi_scrollable = scrollable;

        frm.barang_aksi_scroll_handler = () => {
            requestAnimationFrame(() => {
                const scrollLeft = scrollable.scrollLeft;

                this.fix_aksi_header(frm, scrollLeft);
                this.fix_aksi_filter_header(frm, scrollLeft);
            });
        };

        scrollable.addEventListener(
            "scroll",
            frm.barang_aksi_scroll_handler
        );

        frm.barang_apply_aksi_resize = apply;

        // Penting: jalankan pengaturan posisi sejak pertama kali dibuat
        apply();
    },

    fix_aksi_header(frm, scrollLeft = 0) {
        const dt = frm.barang_datatable;
        if (!dt) return;

        const header = dt.wrapper.querySelector(
            ".dt-cell--col-7.dt-cell--sticky-top"
        );

        if (!header) return;

        header.style.setProperty(
            "transform",
            `translateX(${scrollLeft}px)`,
            "important"
        );
    },

    fix_aksi_filter_header(frm, scrollLeft = 0) {
        const dt = frm.barang_datatable;
        if (!dt) return;

        const cell = dt.wrapper.querySelector(
            ".barang-filter-cell-aksi"
        );

        if (!cell) return;

        cell.style.setProperty(
            "transform",
            `translateX(${scrollLeft}px)`,
            "important"
        );
    },


    /* =====================================================
       RESET DATATABLE
    ===================================================== */

    reset(frm) {
        if (frm.barang_datatable) {
            frm.barang_datatable.destroy();
            frm.barang_datatable = null;
        }

        if (frm.barang_tarif_datatable) {
            frm.barang_tarif_datatable.destroy();
            frm.barang_tarif_datatable = null;
        }

        if (frm.barang_resize_observer) {
            frm.barang_resize_observer.disconnect();
            frm.barang_resize_observer = null;
        }

        frm.barang_expanded_name = null;
        frm.barang_table_state = null;

        if (frm.barang_aksi_scroll_handler && frm.barang_aksi_scrollable) {
            frm.barang_aksi_scrollable.removeEventListener(
                "scroll",
                frm.barang_aksi_scroll_handler
            );
        }

        frm.barang_aksi_scroll_handler = null;
        frm.barang_aksi_scrollable = null;
    }

};
