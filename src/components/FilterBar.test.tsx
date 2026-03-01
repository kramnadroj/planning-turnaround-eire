import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import FilterBar from './FilterBar'

const years = [2010, 2011, 2012, 2013, 2014]

describe('FilterBar', () => {
  it('renders From and To selects', () => {
    render(<FilterBar years={years} fromYear={2010} toYear={2014} onFromYearChange={vi.fn()} onToYearChange={vi.fn()} />)
    expect(screen.getByLabelText('From')).toBeInTheDocument()
    expect(screen.getByLabelText('To')).toBeInTheDocument()
  })

  it('calls onFromYearChange with a number when changed', async () => {
    const handler = vi.fn()
    render(<FilterBar years={years} fromYear={2010} toYear={2014} onFromYearChange={handler} onToYearChange={vi.fn()} />)
    await userEvent.selectOptions(screen.getByLabelText('From'), '2012')
    expect(handler).toHaveBeenCalledWith(2012)
  })

  it('calls onToYearChange with a number when changed', async () => {
    const handler = vi.fn()
    render(<FilterBar years={years} fromYear={2010} toYear={2014} onFromYearChange={vi.fn()} onToYearChange={handler} />)
    await userEvent.selectOptions(screen.getByLabelText('To'), '2013')
    expect(handler).toHaveBeenCalledWith(2013)
  })
})
