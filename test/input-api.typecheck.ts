import type {
  Ui5InputEventListeners,
  Ui5InputFilterFunction,
  Ui5InputProps,
  Ui5InputPublicApi,
  Ui5InputRowResultFunction,
  Ui5InputSuggestionColumn,
  Ui5InputSuggestionItem,
} from '../packages/ui5-vue/src/index'

export function suggestionMethodsStayTypedAndChainable(
  input: Ui5InputPublicApi,
  item: Ui5InputSuggestionItem,
  column: Ui5InputSuggestionColumn,
  row: unknown,
) {
  const filter: Ui5InputFilterFunction = (value, candidate) => String(candidate).startsWith(value)
  const rowResult: Ui5InputRowResultFunction = candidate => String(candidate)
  const chain = input
    .setFilterFunction(filter)
    .setRowResultFunction(rowResult)
    .addSuggestionItem(item)
    .setSelectedItem(item)
    .setSelectedRow(row)
    .insertSuggestionColumn(column, 0)
    .addSuggestionRow(row)

  const found: Ui5InputSuggestionItem | undefined = chain.getSuggestionItemByKey(item.key ?? '')
  const removed: Ui5InputSuggestionItem | null = chain.removeSuggestionItem(0)
  const props: Ui5InputProps = {
    suggestionItems: [item],
    suggestionColumns: [column],
    suggestionRows: [row],
    textFormatter: suggestion => String(suggestion),
  }
  const listeners: Ui5InputEventListeners = {
    'onUpdate:suggestionItems': (items) => { void items },
    'onUpdate:suggestionColumns': (columns) => { void columns },
    'onUpdate:suggestionRows': (rows) => { void rows },
  }

  chain.closeSuggestions()
  chain.showItems(filter)
  return { chain, found, removed, props, listeners }
}
