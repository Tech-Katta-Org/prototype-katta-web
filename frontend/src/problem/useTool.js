// useTool: the canvas's pointer tool (select or connect), and the one event from outside the canvas that changes it: a part link pressed in a result.
import { useState } from 'react'

// Why a new `focus` ends Connect: with Connect on, the part's card stays closed, so the link would pan nowhere now and jump the camera much later, when the reader
// left the tool. Why while rendering and not in an effect: no frame is drawn with both, and it needs no second pass of the views.
export const useTool = (focus) => {
  const [tool, setTool] = useState('select')
  const [seen, setSeen] = useState(focus)
  if (seen !== focus) {
    setSeen(focus)
    if (focus) setTool('select')
  }
  return [tool, setTool]
}
