import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

export interface Column<T> {
  header: React.ReactNode;
  accessor?: keyof T;
  render?: (item: T, index: number) => React.ReactNode;
  className?: string;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (item: T, index: number) => string | number;
  isLoading?: boolean;
  emptyText?: string;
  total?: number;
  limit?: number;
  offset?: number;
  onPageChange?: (newOffset: number) => void;
  className?: string;
}

export function Table<T>({
  columns,
  data,
  keyExtractor,
  isLoading = false,
  emptyText = 'No records found.',
  total,
  limit = 50,
  offset = 0,
  onPageChange,
  className = '',
}: TableProps<T>) {
  const currentPage = Math.floor(offset / limit) + 1;
  const totalPages = total !== undefined ? Math.max(1, Math.ceil(total / limit)) : 1;

  return (
    <div
      className={`overflow-hidden rounded-xl glass-panel shadow-2xl ${className}`}
    >
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-purple-500/10 text-left text-sm">
          <thead className="bg-[#121021]/80 text-[11px] font-semibold text-purple-300/80 uppercase tracking-wider border-b border-purple-500/15">
            <tr>
              {columns.map((col, idx) => (
                <th key={idx} scope="col" className={`px-4 py-3.5 ${col.className || ''}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-purple-500/10 bg-[#0e0d19]/40">
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-14 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <svg
                      className="animate-spin h-7 w-7 text-purple-500 drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-20"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-80"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    <span className="text-xs font-medium text-purple-200">
                      Loading operational records...
                    </span>
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-slate-400">
                  <div className="py-2 text-xs text-slate-400">{emptyText}</div>
                </td>
              </tr>
            ) : (
              data.map((item, rowIdx) => (
                <tr
                  key={keyExtractor(item, rowIdx)}
                  className="hover:bg-purple-900/15 transition-colors duration-150 group"
                >
                  {columns.map((col, colIdx) => (
                    <td
                      key={colIdx}
                      className={`px-4 py-3.5 text-slate-200 text-xs ${col.className || ''}`}
                    >
                      {col.render
                        ? col.render(item, rowIdx)
                        : col.accessor
                        ? String(item[col.accessor] ?? '')
                        : null}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {total !== undefined && onPageChange && total > 0 && (
        <div className="px-5 py-3.5 bg-[#121021]/80 border-t border-purple-500/15 flex items-center justify-between text-xs text-slate-400">
          <div>
            Showing <span className="font-semibold text-purple-200">{Math.min(total, offset + 1)}</span> to{' '}
            <span className="font-semibold text-purple-200">{Math.min(total, offset + data.length)}</span> of{' '}
            <span className="font-semibold text-purple-200">{total}</span> entries
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={offset === 0}
              onClick={() => onPageChange(Math.max(0, offset - limit))}
              icon={<ChevronLeft className="w-3.5 h-3.5" />}
            >
              Previous
            </Button>
            <span className="px-2 font-mono text-xs text-purple-300">
              {currentPage} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={offset + limit >= total}
              onClick={() => onPageChange(offset + limit)}
              icon={<ChevronRight className="w-3.5 h-3.5" />}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
