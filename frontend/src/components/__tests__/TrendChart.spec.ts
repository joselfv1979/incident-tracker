import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import TrendChart from '@/components/TrendChart.vue'
import { formatDay } from '@/utils/charts'

const points = [
  { date: '2026-10-01', created: 2, resolved: 0 },
  { date: '2026-10-02', created: 4, resolved: 1 },
  { date: '2026-10-03', created: 0, resolved: 3 },
]

type Wrapper = ReturnType<typeof mountChart>

function mountChart(data = points) {
  return mount(TrendChart, { props: { points: data } })
}

const chart = (wrapper: Wrapper) => wrapper.find('[role="group"]')

async function press(wrapper: Wrapper, key: string) {
  await chart(wrapper).trigger('keydown', { key })
}

describe('TrendChart', () => {
  it('draws both series and describes the chart for assistive technology', () => {
    const wrapper = mountChart()

    expect(wrapper.find('path.trend-created').attributes('d')).toMatch(/^M/)
    expect(wrapper.find('path.trend-resolved').attributes('d')).toMatch(/^M/)
    expect(wrapper.find('svg').attributes('aria-label')).toContain(
      '6 created and 4 resolved in 3 days',
    )
  })

  it('offers the same data as a table', () => {
    const wrapper = mountChart()

    expect(wrapper.findAll('tbody tr')).toHaveLength(3)
  })

  it('does not break without data', async () => {
    const wrapper = mountChart([])

    await chart(wrapper).trigger('focus')
    await press(wrapper, 'ArrowLeft')

    expect(wrapper.find('svg').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('Created: ')
  })

  describe('reading a day', () => {
    it('shows nothing until the user interacts with the chart', () => {
      const wrapper = mountChart()

      expect(wrapper.text()).not.toContain('Created: ')
      expect(wrapper.find('[aria-live]').text()).toBe('')
    })

    it('shows the last day when the chart gets the focus', async () => {
      const wrapper = mountChart()

      await chart(wrapper).trigger('focus')

      expect(wrapper.text()).toContain(formatDay('2026-10-03'))
      expect(wrapper.text()).toContain('Created: 0')
      expect(wrapper.text()).toContain('Resolved: 3')
    })

    it('moves between the days with the arrow keys and stops at the ends', async () => {
      const wrapper = mountChart()
      await chart(wrapper).trigger('focus')

      await press(wrapper, 'ArrowLeft')
      expect(wrapper.text()).toContain('Created: 4')
      expect(wrapper.text()).toContain('Resolved: 1')

      await press(wrapper, 'ArrowLeft')
      await press(wrapper, 'ArrowLeft')
      expect(wrapper.text()).toContain('Created: 2')

      await press(wrapper, 'ArrowRight')
      await press(wrapper, 'ArrowRight')
      await press(wrapper, 'ArrowRight')
      expect(wrapper.text()).toContain('Resolved: 3')
    })

    it('jumps to the first and the last day with Home and End', async () => {
      const wrapper = mountChart()
      await chart(wrapper).trigger('focus')

      await press(wrapper, 'Home')
      expect(wrapper.text()).toContain('Created: 2')

      await press(wrapper, 'End')
      expect(wrapper.text()).toContain('Resolved: 3')
    })

    it('hides the details with Escape and when the chart loses the focus', async () => {
      const wrapper = mountChart()
      await chart(wrapper).trigger('focus')

      await press(wrapper, 'Escape')
      expect(wrapper.text()).not.toContain('Created: ')

      await chart(wrapper).trigger('focus')
      await chart(wrapper).trigger('blur')
      expect(wrapper.text()).not.toContain('Created: ')
    })

    it('announces the selected day to screen readers', async () => {
      const wrapper = mountChart()
      await chart(wrapper).trigger('focus')
      await press(wrapper, 'ArrowLeft')

      expect(wrapper.find('[aria-live="polite"]').text()).toBe(
        `${formatDay('2026-10-02')}: 4 created, 1 resolved`,
      )
      // the visual tooltip is hidden from them, so it is not read twice
      expect(wrapper.find('[aria-hidden="true"].absolute').exists()).toBe(true)
    })

    it('follows the pointer', async () => {
      const wrapper = mountChart()
      const svg = wrapper.find('svg').element
      vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
        left: 0,
        width: 640,
      } as DOMRect)

      // The plot starts at 36 and is 588 wide: the middle point is at 36 + 294
      chart(wrapper).element.dispatchEvent(
        new MouseEvent('pointermove', { clientX: 330, bubbles: true }),
      )
      await wrapper.vm.$nextTick()

      expect(wrapper.text()).toContain(formatDay('2026-10-02'))
      expect(wrapper.text()).toContain('Created: 4')

      chart(wrapper).element.dispatchEvent(new MouseEvent('pointerleave'))
      await wrapper.vm.$nextTick()

      expect(wrapper.text()).not.toContain('Created: ')
    })

    it('forgets the selection when the data changes', async () => {
      const wrapper = mountChart()
      await chart(wrapper).trigger('focus')
      expect(wrapper.text()).toContain('Created: ')

      await wrapper.setProps({ points: points.slice(0, 2) })

      expect(wrapper.text()).not.toContain('Created: ')
    })
  })
})
