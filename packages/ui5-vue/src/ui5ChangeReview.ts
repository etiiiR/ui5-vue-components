export type Ui5ReviewDecision = 'accept' | 'reject'
export type Ui5ReviewDecisions = Partial<Record<string, Ui5ReviewDecision>>

export interface Ui5ReviewChange {
  id: string
  label: string
  group?: string
  before: unknown
  after: unknown
  description?: string
}

export interface Ui5ChangeReviewProps {
  changes: readonly Ui5ReviewChange[]
  title?: string
  requireAllDecisions?: boolean
  formatValue?: (value: unknown, change: Ui5ReviewChange) => string
  disabled?: boolean
}

export interface Ui5ChangeReviewResult {
  accepted: Ui5ReviewChange[]
  rejected: Ui5ReviewChange[]
  pending: Ui5ReviewChange[]
}
