import van, { State } from "vanjs-core"
const { input, div, label } = van.tags

// TimePickerComponent renders a date picker over the browser-native
// <input type="date">. This deliberately drops the Pikaday dependency (and the
// CDN <link> it injected, which violated strict Content-Security-Policy): the
// native control gives an accessible calendar UI, an ISO `YYYY-MM-DD` value,
// and zero runtime dependencies. The exported signature is unchanged.
let pickerSeq = 0

export const TimePickerComponent = (
  name: string,
  labelString: string,
  classInput: string,
  value: State<string>,
): HTMLElement => {
  // A unique id ties the label to the input even when two pickers share a `name`.
  const id = `${name}-${++pickerSeq}`
  const calendarInput = input({
    type: "date",
    id,
    name,
    class: classInput ? classInput : null,
    // Bound to the State itself (not `.val`): external changes show up, and building the
    // picker inside a caller's derive does not subscribe that derive.
    value,
    onchange: (e: Event) => {
      value.val = (e.target as HTMLInputElement).value
    },
  })

  return div(
    label({ for: id, style: "margin-right: 5px;" }, labelString),
    calendarInput,
  )
}

export default TimePickerComponent
