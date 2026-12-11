// sample-notes.js - example notes shown the first time you open the app, so you can try it
// without signing in. Dates are worked out from today. "Clear sample data" in Settings removes them.
import { addDays, startOfWeek, dayMonth } from '../util/dates.js';

export function sampleNotes(todayYmd) {
  const mon = startOfWeek(todayYmd);
  const d = (n) => addDays(mon, n);
  const hr = 3600000;
  const now = Date.now();
  return [
    { title: 'Shopee campaign plan', folder: 'Ads', updated: now - 1 * hr, body:
`#ads #weekly

Plan for the December push. See [[Ad copy ideas]] for wording and [[Supplier call notes]] for stock limits.

## Tasks
- [x] Pick products to promote
- [ ] Write ad copy @${d(0)} +cal
- [ ] Set the daily budget @${d(0)}..${d(4)} +cal
- [ ] Review the first results @${d(4)}

## Notes
> Keep the first week simple. Compare the results before changing the budget.
` },
    { title: 'Ad copy ideas', folder: 'Ads', updated: now - 5 * hr, body:
`#ads #ideas

Short, friendly lines work best. Back to [[Shopee campaign plan]].

- "Small zines, big feelings"
- Show the price in the first line
- Try one line in Chinese, one in English

## Tasks
- [ ] Draft three headlines @${d(1)}
` },
    { title: 'Zine cover ideas', folder: 'Zines', updated: now - 26 * hr, body:
`#zines #ideas

Halftone, torn edge, two colour print.

## Tasks
- [ ] Zine cover design @${d(1)}..${d(5)}
- [ ] Choose the two print colours @${d(2)}
- [ ] Send the files to the printer @${d(6)} +cal
` },
    { title: 'Supplier call notes', folder: 'Store', updated: now - 74 * hr, body:
`#store

Lead times and the sample order.

- Samples take about 5 working days
- Minimum order is 50 pieces
- Ask about the paper weight again

Related: [[Shopee campaign plan]]

## Tasks
- [ ] Order the samples @${d(2)}
- [ ] Photograph products @${d(1)}..${d(3)}
` },
    { title: 'Chapter 3 terms', folder: 'Personal', updated: now - 98 * hr, body:
`#translation

Word list for the translation.

| English | Chinese |
|---|---|
| notebook | 笔记本 |
| calendar | 日历 |

## Tasks
- [ ] Finish the word list @${d(3)}
` },
    { title: `Daily note, ${dayMonth(todayYmd)}`, folder: '', updated: now - 2 * hr, body:
`#daily

Today: check ads, draft the cover. Remember the [[Shopee campaign plan]] budget.

## Tasks
- [ ] Check the ad budget @${todayYmd}
- [ ] Draft the cover @${todayYmd}

## Notes
Try writing in **bold**, *italic* and \`code\`. Tick a task in the preview to mark it done.
` },
  ];
}
