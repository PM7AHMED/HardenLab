# Overflow sweep

`overflow-check.js` finds every element whose content overflows its box in the running app. It reports three kinds of overflow:

- `spills`: content sticks out of a box whose overflow is visible.
- `scrolls`: a horizontal scrollbar appears.
- `cut`: content is cut by `overflow: hidden` or `clip`, including text ellipsis, on either axis.

It also reports a page that scrolls sideways. Vertical scrolling inside an `overflow-y: auto` area, such as the readings list, is intended and not reported.

Run it on the dev server (`npm run dev`, http://localhost:5173) in the browser pane or a browser console:

```js
const { checkOverflow, checkPages } = await import('/tools/overflow/overflow-check.js');
checkOverflow();                                          // the page on screen
await checkPages(['home', 'jominy', 'bar', 'grossmann']);  // each page by its hash
```

Run it at each width under test (1366, 1440 and 1920 px), with the lecture example loaded on the Jominy page. An empty list for every page means there is no overflow. The script is not part of the app build.
