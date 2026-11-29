import { act, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LogText } from './LogText'
import type { SiteLogState } from './useSiteLog'

function logOf(text: string): SiteLogState {
  return { result: { state: 'ok', text }, error: null, loading: false, reload: () => {} }
}

function selectText(node: Node) {
  act(() => {
    const range = document.createRange()
    range.selectNodeContents(node)
    document.getSelection()?.removeAllRanges()
    document.getSelection()?.addRange(range)
    document.dispatchEvent(new Event('selectionchange'))
  })
}

function clearSelection() {
  act(() => {
    document.getSelection()?.removeAllRanges()
    document.dispatchEvent(new Event('selectionchange'))
  })
}

describe('LogText', () => {
  it('keeps the shown lines while the user has text selected in the log', () => {
    const view = render(<LogText log={logOf('first line\n')} />)
    selectText(screen.getByText('first line'))

    view.rerender(<LogText log={logOf('second line\n')} />)
    expect(screen.getByText('first line')).toBeInTheDocument()
    expect(screen.queryByText('second line')).not.toBeInTheDocument()

    clearSelection()
    expect(screen.getByText('second line')).toBeInTheDocument()
  })

  it('updates right away when nothing is selected', () => {
    const view = render(<LogText log={logOf('first line\n')} />)
    view.rerender(<LogText log={logOf('second line\n')} />)
    expect(screen.getByText('second line')).toBeInTheDocument()
  })
})
