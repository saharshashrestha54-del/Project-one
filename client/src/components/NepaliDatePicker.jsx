import { useState, useEffect, useRef } from 'react'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import NepaliDate from 'nepali-date-converter'
import { getNepaliMonthName, getNepaliMonthLength } from '../utils/dateHelper'

function NepaliDatePicker({ 
  selected, 
  onChange, 
  placeholderText = 'Select date',
  required = false,
  className = '',
  minDate = null,
  maxDate = null,
  align = 'left'
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [currentNepaliYear, setCurrentNepaliYear] = useState(2081)
  const [currentNepaliMonth, setCurrentNepaliMonth] = useState(0)
  const pickerRef = useRef(null)

const minNepali = minDate ? new NepaliDate(minDate) : null
  const maxNepali = maxDate ? new NepaliDate(maxDate) : null
  const minYear = minNepali ? minNepali.getYear() : 1990
  const maxYear = maxNepali ? maxNepali.getYear() : 2100

const canGoPrev = () => {
    if (!minNepali) return true
    if (currentNepaliYear > minNepali.getYear()) return true
    if (currentNepaliYear === minNepali.getYear() && currentNepaliMonth > minNepali.getMonth()) return true
    return false
  }

const canGoNext = () => {
    if (!maxNepali) return true
    if (currentNepaliYear < maxNepali.getYear()) return true
    if (currentNepaliYear === maxNepali.getYear() && currentNepaliMonth < maxNepali.getMonth()) return true
    return false
  }

useEffect(() => {
    const dateToShow = selected || minDate || new Date()
    const nepaliDate = new NepaliDate(dateToShow)
    setCurrentNepaliYear(nepaliDate.getYear())
    setCurrentNepaliMonth(nepaliDate.getMonth())
  }, [selected])

useEffect(() => {
    const handleClickOutside = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handlePrevMonth = () => {
    if (!canGoPrev()) return
    if (currentNepaliMonth === 0) {
      setCurrentNepaliMonth(11)
      setCurrentNepaliYear(currentNepaliYear - 1)
    } else {
      setCurrentNepaliMonth(currentNepaliMonth - 1)
    }
  }

  const handleNextMonth = () => {
    if (!canGoNext()) return
    if (currentNepaliMonth === 11) {
      setCurrentNepaliMonth(0)
      setCurrentNepaliYear(currentNepaliYear + 1)
    } else {
      setCurrentNepaliMonth(currentNepaliMonth + 1)
    }
  }

  const handleDateClick = (day) => {
    try {
      const nepaliDate = new NepaliDate(currentNepaliYear, currentNepaliMonth, day)
      const adDate = nepaliDate.toJsDate()
      
      if (minDate && adDate < minDate) return
      if (maxDate && adDate > maxDate) return
      
      onChange(adDate)
      setIsOpen(false)
    } catch (error) {
      console.error('Error selecting Nepali date:', error)
    }
  }

  const formatDisplayDate = () => {
    if (!selected) return ''
    try {
      const nepaliDate = new NepaliDate(selected)
      const year = nepaliDate.getYear()
      const month = String(nepaliDate.getMonth() + 1).padStart(2, '0')
      const day = String(nepaliDate.getDate()).padStart(2, '0')
      return `${year}-${month}-${day} BS`
    } catch {
      return ''
    }
  }

const isToday = (day) => {
    try {
      const todayNepali = new NepaliDate(new Date())
      return todayNepali.getYear() === currentNepaliYear &&
        todayNepali.getMonth() === currentNepaliMonth &&
        todayNepali.getDate() === day
    } catch {
      return false
    }
  }

  const renderCalendar = () => {
    const daysInMonth = getNepaliMonthLength(currentNepaliYear, currentNepaliMonth)
    const firstDayOfMonth = new NepaliDate(currentNepaliYear, currentNepaliMonth, 1)
    const startDayOfWeek = firstDayOfMonth.toJsDate().getDay()

    const days = []
    const selectedNepaliDate = selected ? new NepaliDate(selected) : null

    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="nepali-calendar-day empty" />)
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const isSelected = selectedNepaliDate &&
        selectedNepaliDate.getYear() === currentNepaliYear &&
        selectedNepaliDate.getMonth() === currentNepaliMonth &&
        selectedNepaliDate.getDate() === day

      let isDisabled = false
      try {
        const nepaliDate = new NepaliDate(currentNepaliYear, currentNepaliMonth, day)
        const adDate = nepaliDate.toJsDate()
        if (minDate && adDate < minDate) isDisabled = true
        if (maxDate && adDate > maxDate) isDisabled = true
      } catch {
        isDisabled = true
      }

      const todayClass = isToday(day) ? 'today' : ''

      days.push(
        <div
          key={day}
          className={`nepali-calendar-day ${isSelected ? 'selected' : ''} ${isDisabled ? 'disabled' : ''} ${todayClass}`}
          onClick={() => !isDisabled && handleDateClick(day)}
        >
          {day}
        </div>
      )
    }

    return days
  }

const yearOptions = []
  for (let y = minYear; y <= Math.max(maxYear, minYear + 5); y++) {
    yearOptions.push(y)
  }

const getAvailableMonths = () => {
    const months = []
    for (let i = 0; i < 12; i++) {
      let disabled = false
      if (minNepali && currentNepaliYear === minNepali.getYear() && i < minNepali.getMonth()) {
        disabled = true
      }
      if (maxNepali && currentNepaliYear === maxNepali.getYear() && i > maxNepali.getMonth()) {
        disabled = true
      }
      months.push({ index: i, name: getNepaliMonthName(i), disabled })
    }
    return months
  }

  return (
    <div className="nepali-date-picker" ref={pickerRef} onClick={() => setIsOpen(!isOpen)} style={{ cursor: 'pointer' }}>
      <input
        type="text"
        className={`input ${className}`}
        value={formatDisplayDate()}
        placeholder={placeholderText}
        readOnly
        required={required}
        style={{ cursor: 'pointer' }}
      />
      <Calendar 
        className='date-icon'
        size={16} 
      />
      
      {isOpen && (
        <div className={`nepali-calendar-dropdown ${align === 'right' ? 'align-right' : ''}`} onClick={e => e.stopPropagation()}>
          {}
          <div className="nepali-calendar-header">
            <button
              type="button"
              className={`nepali-calendar-nav-btn ${!canGoPrev() ? 'nav-disabled' : ''}`}
              onClick={handlePrevMonth}
              disabled={!canGoPrev()}
            >
              <ChevronLeft size={16} />
            </button>
            <div className="nepali-calendar-selects">
              <select
                className="nepali-calendar-select"
                value={currentNepaliMonth}
                onChange={(e) => setCurrentNepaliMonth(Number(e.target.value))}
              >
                {getAvailableMonths().map((m) => (
                  <option key={m.index} value={m.index} disabled={m.disabled}>
                    {m.name}
                  </option>
                ))}
              </select>
              <select
                className="nepali-calendar-select year"
                value={currentNepaliYear}
                onChange={(e) => setCurrentNepaliYear(Number(e.target.value))}
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className={`nepali-calendar-nav-btn ${!canGoNext() ? 'nav-disabled' : ''}`}
              onClick={handleNextMonth}
              disabled={!canGoNext()}
            >
              <ChevronRight size={16} />
            </button>
          </div>
          
          {}
          <div className="nepali-calendar-weekdays">
            <div className="nepali-calendar-weekday">Su</div>
            <div className="nepali-calendar-weekday">Mo</div>
            <div className="nepali-calendar-weekday">Tu</div>
            <div className="nepali-calendar-weekday">We</div>
            <div className="nepali-calendar-weekday">Th</div>
            <div className="nepali-calendar-weekday">Fr</div>
            <div className="nepali-calendar-weekday sat">Sa</div>
          </div>
          
          {}
          <div className="nepali-calendar-grid">
            {renderCalendar()}
          </div>

          {}
          <div className="nepali-calendar-footer">
            <button
              type="button"
              className="nepali-calendar-today-btn"
              onClick={() => {
                const today = new Date()
                if (minDate && today < minDate) return
                const todayNepali = new NepaliDate(today)
                setCurrentNepaliYear(todayNepali.getYear())
                setCurrentNepaliMonth(todayNepali.getMonth())
                onChange(today)
                setIsOpen(false)
              }}
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default NepaliDatePicker
