import { useState, useMemo } from 'react'

interface UsePaginationOptions {
  totalItems: number
  pageSize?: number
}

export function usePagination({ totalItems, pageSize = 50 }: UsePaginationOptions) {
  const [currentPage, setCurrentPage] = useState(1)

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))

  // Recalcular si hay menos ítems que antes (ej: después de filtrar)
  const safePage = Math.min(currentPage, totalPages)

  const startIndex = (safePage - 1) * pageSize
  const endIndex = startIndex + pageSize

  const goToPage = (page: number) => {
    setCurrentPage(Math.min(Math.max(1, page), totalPages))
  }

  const goToFirst = () => setCurrentPage(1)
  const goToLast = () => setCurrentPage(totalPages)
  const goToPrev = () => goToPage(safePage - 1)
  const goToNext = () => goToPage(safePage + 1)

  const reset = () => setCurrentPage(1)

  return {
    currentPage: safePage,
    totalPages,
    pageSize,
    startIndex,
    endIndex,
    goToPage,
    goToFirst,
    goToLast,
    goToPrev,
    goToNext,
    reset,
    hasPrev: safePage > 1,
    hasNext: safePage < totalPages,
  }
}

export function paginateItems<T>(items: T[], startIndex: number, endIndex: number): T[] {
  return items.slice(startIndex, endIndex)
}
