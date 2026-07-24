import NepaliDate from 'nepali-date-converter'

export function formatDate(dateInput, system = 'AD', options = {}) {
  if (!dateInput) return 'N/A'
  
  const dateObj = new Date(dateInput)
  if (isNaN(dateObj.getTime())) return 'Invalid Date'

  const activeSystem = system || 'AD'

  if (activeSystem === 'BS') {
    try {
      const nepaliDate = new NepaliDate(dateObj)

if (options.weekday) {
        const weekdayLabel = dateObj.toLocaleDateString(undefined, { weekday: options.weekday })
        return `${weekdayLabel}, ${nepaliDate.format('YYYY-MM-DD')} BS`
      }
      
      return `${nepaliDate.format('YYYY-MM-DD')} BS`
    } catch (e) {
      console.error('Nepali date conversion error:', e)
      return dateObj.toLocaleDateString() + ' AD'
    }
  }

const formattedAD = dateObj.toLocaleDateString(undefined, options)
  return `${formattedAD} AD`
}

export function getNepaliMonthName(monthIndex) {
  const NEPALI_MONTHS = [
    'Baisakh', 'Jestha', 'Ashadh', 'Shrawan', 'Bhadra', 'Ashwin',
    'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra'
  ]
  return NEPALI_MONTHS[monthIndex] || ''
}

export function getNepaliMonthLength(year, monthIndex) {
  try {
    const temp = new NepaliDate(year, monthIndex, 1)
    let days = 0
    for (let i = 1; i <= 32; i++) {
      temp.setDate(i)
      if (temp.getDate() === i) {
        days = i
      } else {
        break
      }
    }
    return days
  } catch {
    return 30 
  }
}

export function getPublicHolidayName(dateInput) {
  if (!dateInput) return null
  const dateObj = new Date(dateInput)
  if (isNaN(dateObj.getTime())) return null

  const month = dateObj.getMonth() 
  const day = dateObj.getDate() 

if (month === 4 && day === 1) return 'Labour Day'
  if (month === 11 && day === 25) return 'Christmas Day'

try {
    const npDate = new NepaliDate(dateObj)
    const npMonth = npDate.getMonth()
    const npDay = npDate.getDate()

    if (npMonth === 0 && npDay === 1) return 'Nepali New Year'
    if (npMonth === 1 && npDay === 15) return 'Republic Day'
    if (npMonth === 5 && npDay === 3) return 'Constitution Day'
    if (npMonth === 8 && npDay === 27) return 'Prithvi Jayanti'
    if (npMonth === 9 && npDay === 1) return 'Maghe Sankranti'
  } catch {
    
  }

return null
}
