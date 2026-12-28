// Dec 2027 through Nov 2028. 365 dates including leap day, Jan 1 and both Chicago DST boundaries.
const dates = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2027, 11, 2 + i)).toISOString().slice(0, 10))
function calendar(age) {
  const special = [
    '12-02',
    '12-03',
    '12-04',
    '12-05',
    '12-06',
    '12-07',
    '12-08',
    '12-31',
    '01-01',
    '02-29',
    '03-12',
    '11-05',
    '11-30',
  ]
  return dates.map((date, i) => {
    const short = date.slice(5)
    const hour =
      short === '12-31'
        ? '23:59:28'
        : short === '03-12' || short === '11-05'
          ? '01:59:28'
          : age === 'adult'
            ? '20:15:00'
            : age === '14'
              ? '18:01:00'
              : '16:05:00'
    const d = new Date(date + 'T' + hour)
    const play =
      age === '14' && short === '01-14'
        ? false
        : (age === '14' && short === '01-22') ||
          special.includes(short) ||
          (date.endsWith('-14') && short !== '12-14') ||
          (age === 'adult' && [2, 8, 20, 26].includes(d.getDate()) && ![0, 6].includes(d.getMonth()))
    return { date, i, at: +d, play }
  })
}
module.exports = calendar
