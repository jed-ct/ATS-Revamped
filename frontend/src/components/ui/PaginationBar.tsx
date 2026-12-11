"use client";

import React, { useState } from "react";

interface PaginationBarProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (nextPage: number) => void;
  showInfo?: boolean;
}

export function PaginationBar({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  showInfo = true,
}: PaginationBarProps) {
  const [jumpVal, setJumpVal] = useState("");

  if (total === 0) return null;

  const startRow = (page - 1) * limit + 1;
  const endRow = Math.min(page * limit, total);

  const windowStart = Math.max(1, page - 2);
  const windowEnd = Math.min(totalPages, page + 2);
  const pages: number[] = [];
  for (let p = windowStart; p <= windowEnd; p++) pages.push(p);

  const handleJumpKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const num = Number.parseInt(jumpVal, 10);
    if (!Number.isNaN(num)) {
      const clamped = Math.min(Math.max(1, num), totalPages);
      onPageChange(clamped);
      setJumpVal("");
    }
  };

  return (
    <div className="pagination">
      {showInfo && (
        <div className="pagination-info">
          Showing <b>{startRow}</b> - <b>{endRow}</b> out of <b>{total}</b> results
        </div>
      )}

      {totalPages > 1 && (
        <div className="pagination-links">
          {page > 1 ? (
            <>
              <a
                href={`#page-1`}
                onClick={(e) => {
                  e.preventDefault();
                  onPageChange(1);
                }}
              >
                &laquo; First
              </a>
              <a
                href={`#page-${page - 1}`}
                onClick={(e) => {
                  e.preventDefault();
                  onPageChange(page - 1);
                }}
              >
                &lsaquo; Prev
              </a>
            </>
          ) : (
            <>
              <span className="disabled">&laquo; First</span>
              <span className="disabled">&lsaquo; Prev</span>
            </>
          )}

          {windowStart > 1 && (
            <>
              <a
                href="#page-1"
                onClick={(e) => {
                  e.preventDefault();
                  onPageChange(1);
                }}
              >
                1
              </a>
              {windowStart > 2 && <span className="ellipsis">...</span>}
            </>
          )}

          {pages.map((p) =>
            p === page ? (
              <span key={p} className="active">
                {p}
              </span>
            ) : (
              <a
                key={p}
                href={`#page-${p}`}
                onClick={(e) => {
                  e.preventDefault();
                  onPageChange(p);
                }}
              >
                {p}
              </a>
            )
          )}

          {windowEnd < totalPages && (
            <>
              {windowEnd < totalPages - 1 && <span className="ellipsis">...</span>}
              <a
                href={`#page-${totalPages}`}
                onClick={(e) => {
                  e.preventDefault();
                  onPageChange(totalPages);
                }}
              >
                {totalPages}
              </a>
            </>
          )}

          {page < totalPages ? (
            <>
              <a
                href={`#page-${page + 1}`}
                onClick={(e) => {
                  e.preventDefault();
                  onPageChange(page + 1);
                }}
              >
                Next &rsaquo;
              </a>
              <a
                href={`#page-${totalPages}`}
                onClick={(e) => {
                  e.preventDefault();
                  onPageChange(totalPages);
                }}
              >
                Last &raquo;
              </a>
            </>
          ) : (
            <>
              <span className="disabled">Next &rsaquo;</span>
              <span className="disabled">Last &raquo;</span>
            </>
          )}

          <div className="pagination-jump">
            <span>Go to:</span>
            <input
              type="text"
              inputMode="numeric"
              className="page-jump-input"
              value={jumpVal}
              placeholder={String(page)}
              aria-label="Jump to page number"
              onChange={(e) => setJumpVal(e.target.value.replace(/[^0-9]/g, ""))}
              onKeyDown={handleJumpKey}
            />
            <span>/ {totalPages}</span>
          </div>
        </div>
      )}
    </div>
  );
}
