import { useState, useEffect } from "react";
import type { ReactNode } from "react";

interface Column {
  label: string;
  key: string;
  format?: (value: any, row?: any) => ReactNode;
}

interface Props {
  columns?: Column[];
  data?: any[];
  searchTerm?: string;
  itemsPerPageOptions?: number[];
  children?: ReactNode;
}

export default function TableData({
  columns = [],
  data = [],
  searchTerm = "",
  itemsPerPageOptions = [5, 10, 25, 50, 100, 200, 500],
  children,
}: Props) {
  const [filteredData, setFilteredData] = useState<any[]>([]);
  const [perPage, setPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // ================= FILTER =================
  useEffect(() => {
    if (!searchTerm) {
      setFilteredData(data);
    } else {
      const lower = searchTerm.toLowerCase();
      const filtered = data.filter((row) =>
        Object.values(row).some((val) =>
          val?.toString().toLowerCase().includes(lower)
        )
      );
      setFilteredData(filtered);
      setCurrentPage(1);
    }
  }, [searchTerm, data]);

  // ================= PAGINATION =================
  const totalPages = Math.ceil(filteredData.length / perPage);
  const paginated = filteredData.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage
  );

  return (
    <div className="w-full space-y-4">
      {/* ================= SHOW ENTRIES ================= */}
      <div className="flex items-center gap-2 text-sm text-gray-600">
        <label>Tampilkan</label>
        <select
          value={perPage}
          onChange={(e) => {
            setPerPage(Number(e.target.value));
            setCurrentPage(1);
          }}
          className="border border-gray-300 rounded-md px-2 py-1 text-sm
                     focus:ring-2 focus:ring-red-500/30"
        >
          {itemsPerPageOptions.map((num) => (
            <option key={num} value={num}>
              {num}
            </option>
          ))}
        </select>
        <span>Entri</span>
      </div>

      {/* ================= TABLE ================= */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-gray-700 border-collapse">
          <thead className="bg-[#f5f7fa] text-gray-700 font-semibold border-y border-gray-200">
            <tr>
              {columns.map((col, i) => (
                <th key={i} className="px-4 py-3 text-left select-none">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {paginated.length > 0 ? (
              paginated.map((row, i) => (
                <tr
                  key={i}
                  className={`${
                    i % 2 === 0 ? "bg-white" : "bg-[#f9fafb]"
                  } hover:bg-red-50 transition-colors`}
                >
                  {columns.map((col, j) => (
                    <td
                      key={j}
                      className="px-4 py-3 border-t border-gray-100"
                    >
                      {col.format
                        ? col.format(row[col.key], row)
                        : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length}
                  className="text-center py-6 text-gray-500 italic"
                >
                  Tidak ada data untuk ditampilkan
                </td>
              </tr>
            )}
          </tbody>

          {children}
        </table>
      </div>

      {/* ================= PAGINATION ================= */}
      {filteredData.length > perPage && (
        <div className="flex justify-end items-center gap-2 mt-4 text-sm text-gray-600">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(1)}
            className={`px-3 py-1 rounded-md border ${
              currentPage === 1
                ? "text-gray-400 border-gray-200 cursor-not-allowed"
                : "text-red-600 border-gray-300 hover:bg-red-50"
            }`}
          >
            First
          </button>

          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => p - 1)}
            className={`px-3 py-1 rounded-md border ${
              currentPage === 1
                ? "text-gray-400 border-gray-200 cursor-not-allowed"
                : "text-red-600 border-gray-300 hover:bg-red-50"
            }`}
          >
            Prev
          </button>

          <span className="px-3 py-1 bg-red-600 text-white rounded-md">
            {currentPage}
          </span>

          <button
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((p) => p + 1)}
            className={`px-3 py-1 rounded-md border ${
              currentPage === totalPages
                ? "text-gray-400 border-gray-200 cursor-not-allowed"
                : "text-red-600 border-gray-300 hover:bg-red-50"
            }`}
          >
            Next
          </button>

          <button
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(totalPages)}
            className={`px-3 py-1 rounded-md border ${
              currentPage === totalPages
                ? "text-gray-400 border-gray-200 cursor-not-allowed"
                : "text-red-600 border-gray-300 hover:bg-red-50"
            }`}
          >
            Last
          </button>
        </div>
      )}
    </div>
  );
}
