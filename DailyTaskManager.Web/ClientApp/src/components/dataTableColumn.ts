/**
 * Types for DataTable.vue, in their own file so pages can import them.
 */

/** One column of a DataTable whose rows are of type T. */
export interface DataTableColumn<T> {
  /** The row property shown in this column. Also the name of its slot: key "name" → slot "cell-name". */
  key: keyof T & string
  /** The column header. */
  label: string
  /** "end" for numbers, so they line up (the right side in English). Default: "start". */
  align?: 'start' | 'end'
}
