<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { TrendPoint } from '@/api/stats'
import { formatDay, nearestIndex, niceMax, toPath, toPoints, xOfIndex } from '@/utils/charts'

const props = defineProps<{ points: TrendPoint[] }>()

const WIDTH = 640
const HEIGHT = 220
const MARGIN = { top: 10, right: 16, bottom: 28, left: 36 }
const plotWidth = WIDTH - MARGIN.left - MARGIN.right
const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom

const svg = ref<SVGSVGElement | null>(null)
// Index of the day being read, or null when nothing is selected
const active = ref<number | null>(null)

const max = computed(() =>
  niceMax(Math.max(0, ...props.points.flatMap((point) => [point.created, point.resolved]))),
)

const createdPath = computed(() =>
  toPath(
    toPoints(
      props.points.map((p) => p.created),
      plotWidth,
      plotHeight,
      max.value,
    ),
  ),
)
const resolvedPath = computed(() =>
  toPath(
    toPoints(
      props.points.map((p) => p.resolved),
      plotWidth,
      plotHeight,
      max.value,
    ),
  ),
)

// Only whole numbers make sense when counting incidents
const ticks = computed(() =>
  [...new Set([0, max.value / 2, max.value])].filter((tick) => Number.isInteger(tick)),
)

function yOf(value: number): number {
  return plotHeight - (value / max.value) * plotHeight
}

const labels = computed(() => {
  const last = props.points.length - 1
  if (last < 0) return []
  const indexes = last === 0 ? [0] : [...new Set([0, Math.floor(last / 2), last])]
  return indexes.map((index) => ({
    x: xOfIndex(index, plotWidth, props.points.length),
    text: formatDay(props.points[index]!.date),
  }))
})

const totalCreated = computed(() => props.points.reduce((sum, point) => sum + point.created, 0))
const totalResolved = computed(() => props.points.reduce((sum, point) => sum + point.resolved, 0))

const activePoint = computed(() =>
  active.value === null ? null : (props.points[active.value] ?? null),
)
const activeX = computed(() => xOfIndex(active.value ?? 0, plotWidth, props.points.length))

// The tooltip sits over the chart, so it is placed as a percentage of its width and
// kept inside the edges
const tooltipLeft = computed(() => ((MARGIN.left + activeX.value) / WIDTH) * 100)
const tooltipShift = computed(() =>
  tooltipLeft.value < 18 ? '0%' : tooltipLeft.value > 82 ? '-100%' : '-50%',
)

const description = computed(() =>
  activePoint.value
    ? `${formatDay(activePoint.value.date)}: ${activePoint.value.created} created, ${activePoint.value.resolved} resolved`
    : '',
)

function selectFromPointer(event: MouseEvent) {
  const element = svg.value
  if (!element || props.points.length === 0) return
  const rect = element.getBoundingClientRect()
  if (rect.width === 0) return
  // The drawing is scaled to the width of the page: convert back to its own units
  const x = (event.clientX - rect.left) * (WIDTH / rect.width) - MARGIN.left
  active.value = nearestIndex(x, plotWidth, props.points.length)
}

function onPointerLeave(event: PointerEvent) {
  // With a finger there is no "leaving": the selection stays until the next touch
  if (event.pointerType !== 'touch') active.value = null
}

function onFocus() {
  if (active.value === null && props.points.length > 0) active.value = props.points.length - 1
}

function onKeydown(event: KeyboardEvent) {
  const last = props.points.length - 1
  if (last < 0) return
  const current = active.value ?? last

  switch (event.key) {
    case 'ArrowLeft':
      active.value = Math.max(current - 1, 0)
      break
    case 'ArrowRight':
      active.value = Math.min(current + 1, last)
      break
    case 'Home':
      active.value = 0
      break
    case 'End':
      active.value = last
      break
    case 'Escape':
      active.value = null
      return
    default:
      return
  }
  event.preventDefault()
}

// A new period means other days: the old selection would point to the wrong one
watch(
  () => props.points,
  () => {
    active.value = null
  },
)
</script>

<template>
  <figure class="m-0">
    <div
      class="relative touch-pan-y rounded-lg outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary"
      role="group"
      tabindex="0"
      aria-label="Daily activity chart. Use the left and right arrow keys to read each day."
      @pointermove="selectFromPointer"
      @pointerdown="selectFromPointer"
      @pointerleave="onPointerLeave"
      @focus="onFocus"
      @blur="active = null"
      @keydown="onKeydown"
    >
      <svg
        ref="svg"
        :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
        class="h-auto w-full"
        role="img"
        :aria-label="`Incidents created and resolved per day: ${totalCreated} created and ${totalResolved} resolved in ${points.length} days`"
      >
        <g :transform="`translate(${MARGIN.left}, ${MARGIN.top})`">
          <g v-for="tick in ticks" :key="tick">
            <line class="stroke-line" x1="0" :x2="plotWidth" :y1="yOf(tick)" :y2="yOf(tick)" />
            <text
              class="fill-muted text-[11px]"
              x="-8"
              :y="yOf(tick)"
              text-anchor="end"
              dominant-baseline="middle"
            >
              {{ tick }}
            </text>
          </g>
          <path class="trend-created stroke-primary stroke-2" :d="createdPath" fill="none" />
          <path
            class="trend-resolved stroke-success stroke-2 [stroke-dasharray:6_4]"
            :d="resolvedPath"
            fill="none"
          />
          <text
            v-for="label in labels"
            :key="label.text"
            class="fill-muted text-[11px]"
            :x="label.x"
            :y="plotHeight + 18"
            :text-anchor="label.x === 0 ? 'start' : label.x === plotWidth ? 'end' : 'middle'"
          >
            {{ label.text }}
          </text>

          <g v-if="activePoint" aria-hidden="true">
            <line
              class="stroke-muted"
              stroke-dasharray="3 3"
              :x1="activeX"
              :x2="activeX"
              y1="0"
              :y2="plotHeight"
            />
            <circle
              :cx="activeX"
              :cy="yOf(activePoint.created)"
              r="4"
              stroke-width="2"
              class="fill-surface stroke-primary"
            />
            <circle
              :cx="activeX"
              :cy="yOf(activePoint.resolved)"
              r="4"
              stroke-width="2"
              class="fill-surface stroke-success"
            />
          </g>
        </g>
      </svg>

      <!-- Visual only: screen readers get the same information from the live region below -->
      <div
        v-if="activePoint"
        class="pointer-events-none absolute top-1 z-10 rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg"
        :style="{ left: `${tooltipLeft}%`, transform: `translateX(${tooltipShift})` }"
        aria-hidden="true"
      >
        <p class="m-0 mb-1 font-medium">{{ formatDay(activePoint.date) }}</p>
        <p class="m-0 flex items-center gap-2">
          <span class="inline-block h-0 w-4 border-t-2 border-primary" />
          Created: <strong>{{ activePoint.created }}</strong>
        </p>
        <p class="m-0 flex items-center gap-2">
          <span class="inline-block h-0 w-4 border-t-2 border-dashed border-success" />
          Resolved: <strong>{{ activePoint.resolved }}</strong>
        </p>
      </div>

      <p class="sr-only" aria-live="polite">{{ description }}</p>
    </div>

    <figcaption class="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
      <span class="inline-flex items-center gap-2">
        <span class="inline-block h-0 w-6 border-t-2 border-primary" aria-hidden="true" />
        Created ({{ totalCreated }})
      </span>
      <span class="inline-flex items-center gap-2">
        <span
          class="inline-block h-0 w-6 border-t-2 border-dashed border-success"
          aria-hidden="true"
        />
        Resolved ({{ totalResolved }})
      </span>
    </figcaption>

    <details class="mt-3">
      <summary>Show data table</summary>
      <div class="mt-2 max-h-64 overflow-auto rounded-lg border border-line">
        <table>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Created</th>
              <th scope="col">Resolved</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="point in points" :key="point.date">
              <td>{{ formatDay(point.date) }}</td>
              <td>{{ point.created }}</td>
              <td>{{ point.resolved }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </figure>
</template>
