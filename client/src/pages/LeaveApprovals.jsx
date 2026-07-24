import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import DashboardLayout from '../components/layout/DashboardLayout'
import { getPendingLeaves, getAllLeaves, deptHeadReview, hrReview, cancelLeave } from '../api/leaveActions'
import { formatDate } from '../utils/dateHelper'
import { Clock, CheckCircle, XCircle, AlertCircle, Info, ChevronDown, ChevronUp, MessageSquare } from 'lucide-react'
import ConfirmationModal from '../components/ConfirmationModal'

const STATUS_STYLES = {
  PENDING:                    { cls: 'badge-amber',  icon: <Clock size={12} /> },
  CANCELLATION_PENDING:       { cls: 'badge-amber',  icon: <Clock size={12} /> },
  DEPT_APPROVED:              { cls: 'badge-blue',   icon: <CheckCircle size={12} /> },
  CANCELLATION_DEPT_APPROVED: { cls: 'badge-blue',   icon: <CheckCircle size={12} /> },
  APPROVED:                   { cls: 'badge-green',  icon: <CheckCircle size={12} /> },
  REJECTED:                   { cls: 'badge-red',    icon: <XCircle size={12} /> },
  CANCELLED:                  { cls: 'badge-gray',   icon: <AlertCircle size={12} /> },
}

function statusBadge(status) {
  const s = STATUS_STYLES[status] || { cls: 'badge-gray', icon: null }
  let label = status
  if (status === 'DEPT_APPROVED') label = 'Dept Approved'
  else if (status === 'CANCELLATION_PENDING') label = 'Cancellation Pending'
  else if (status === 'CANCELLATION_DEPT_APPROVED') label = 'Cancellation Approved (Dept)'
  return (
    <span className={`badge ${s.cls}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      {s.icon} {label}
    </span>
  )
}

function renderNoteAndDeduction(note) {
  if (!note) return null
  const match = note.match(/\[deducted:(\d+)\]/)
  if (match) {
    const days = match[1]
    const cleanedNote = note.replace(/\[deducted:\d+\]/, '').trim()
    return (
      <div>
        {cleanedNote && <div className='step-note'>"{cleanedNote}"</div>}
        <div style={{ marginTop: 4 }}>
          <span className='badge badge-violet' style={{ fontSize: '10px', display: 'inline-flex', padding: '2px 8px' }}>
            {days} day{days !== '1' ? 's' : ''} deducted from balance
          </span>
        </div>
      </div>
    )
  }
  return <div className='step-note'>"{note}"</div>
}

export default function LeaveApprovals() {
  const dispatch = useDispatch()
  const { user } = useSelector(state => state.auth)
  const { pendingLeaves, allLeaves, loading } = useSelector(state => state.leaves)
  const [activeTab, setActiveTab] = useState('pending') 
  const [expandedId, setExpandedId] = useState(null)
  const [reviewNote, setReviewNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: '',
    type: 'warning',
    onConfirm: null
  })

  const handleApproveClick = (leave) => {
    setConfirmModal({
      isOpen: true,
      title: 'Approve Leave Request',
      message: `Are you sure you want to approve the leave request for ${leave.employee_name} (${leave.days_requested} days)?`,
      confirmText: 'Approve',
      type: 'info',
      onConfirm: () => {
        handleReview(leave, 'approve')
        setConfirmModal(prev => ({ ...prev, isOpen: false }))
      }
    })
  }

  const handleRejectClick = (leave) => {
    if (!reviewNote.trim()) {
      toast.error('Please specify a review note/reason for rejection')
      return
    }
    setConfirmModal({
      isOpen: true,
      title: 'Reject Leave Request',
      message: `Are you sure you want to reject the leave request for ${leave.employee_name}?`,
      confirmText: 'Reject',
      type: 'danger',
      onConfirm: () => {
        handleReview(leave, 'reject')
        setConfirmModal(prev => ({ ...prev, isOpen: false }))
      }
    })
  }

  const handleCancelApprovedClick = (leave) => {
    setConfirmModal({
      isOpen: true,
      title: 'Cancel Approved Leave',
      message: `Are you sure you want to cancel the approved leave for ${leave.employee_name}? This will mark it as CANCELLED and restore the employee's leave balance.`,
      confirmText: 'Cancel Leave',
      type: 'danger',
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }))
        setSubmitting(true)
        const ok = await dispatch(cancelLeave(leave.id))
        setSubmitting(false)
        if (ok) {
          setExpandedId(null)
          if (activeTab === 'pending') {
            dispatch(getPendingLeaves())
          } else {
            dispatch(getAllLeaves())
          }
        }
      }
    })
  }

  const canViewAll = user?.role !== 'DEPARTMENT_HEAD'

  useEffect(() => {
    if (activeTab === 'pending') {
      dispatch(getPendingLeaves())
    } else if (canViewAll) {
      dispatch(getAllLeaves())
    }
  }, [dispatch, activeTab, canViewAll])

  const toggleExpand = (id) => {
    if (expandedId === id) {
      setExpandedId(null)
      setReviewNote('')
    } else {
      setExpandedId(id)
      setReviewNote('')
    }
  }

  const handleReview = async (leave, action) => {
    const isDeptHead = user?.role === 'DEPARTMENT_HEAD'
    const isHR = user?.role === 'HR'
    const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(user?.role)

    let ok = false
    setSubmitting(true)

    const isCancel = leave.status.includes('CANCELLATION')

if (['PENDING', 'CANCELLATION_PENDING'].includes(leave.status)) {
      if (isDeptHead || isAdmin) {
        ok = await dispatch(deptHeadReview(leave.id, action, reviewNote, isCancel))
      } else {
        toast.error('Only Department Heads or Admins can perform Step 1 review')
      }
    } else if (['DEPT_APPROVED', 'CANCELLATION_DEPT_APPROVED'].includes(leave.status)) {
      if (isHR || isAdmin) {
        ok = await dispatch(hrReview(leave.id, action, reviewNote, isCancel))
      } else {
        toast.error('Only HR or Admins can perform Step 2 final review')
      }
    } else {
      toast.error('This request cannot be reviewed in its current status')
    }

    setSubmitting(false)
    if (ok) {
      setExpandedId(null)
      setReviewNote('')
      
      if (activeTab === 'pending') {
        dispatch(getPendingLeaves())
      } else {
        dispatch(getAllLeaves())
      }
    }
  }

  const list = activeTab === 'pending' ? pendingLeaves : allLeaves

const canUserReview = (leave) => {
    const isDeptHead = user?.role === 'DEPARTMENT_HEAD'
    const isHR = user?.role === 'HR'
    const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(user?.role)

    if (['PENDING', 'CANCELLATION_PENDING'].includes(leave.status)) {
      return isDeptHead || isAdmin
    }
    if (['DEPT_APPROVED', 'CANCELLATION_DEPT_APPROVED'].includes(leave.status)) {
      return isHR || isAdmin
    }
    return false
  }

  return (
    <DashboardLayout>
      <div className='topbar'>
        <div className='topbar-title'>Leave Approvals</div>
        {loading && <span className='badge badge-amber'>Loading</span>}
      </div>

      <div className='page-content'>
        {}
        <div className='leave-tab-container'>
          <button
            onClick={() => { setActiveTab('pending'); setExpandedId(null); }}
            className={`btn ${activeTab === 'pending' ? 'btn-gold' : 'btn-outline'}`}
          >
            Pending Review
          </button>
          {canViewAll && (
            <button
              onClick={() => { setActiveTab('all'); setExpandedId(null); }}
              className={`btn ${activeTab === 'all' ? 'btn-gold' : 'btn-outline'}`}
            >
              All Requests History
            </button>
          )}
        </div>

        <div className='card'>
          <div className='card-header'>
            <div className='card-title'>
              {activeTab === 'pending' ? 'Awaiting Approvals' : 'All Requests Log'}
            </div>
            <span className='badge badge-amber'>{list.length} item{list.length !== 1 ? 's' : ''}</span>
          </div>

          <div className='table-wrap'>
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Leave Type</th>
                  <th>Dates</th>
                  <th>Days</th>
                  <th>Status</th>
                  <th style={{ width: 80, textAlign: 'center' }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {list.map((l) => {
                  const isExpanded = expandedId === l.id
                  const reviewable = canUserReview(l) && activeTab === 'pending'

                  return (
                    <React.Fragment key={l.id}>
                      <tr onClick={() => toggleExpand(l.id)}>
                        <td>
                          <div className='leave-history-name-bold'>{l.employee_name}</div>
                          <div className='leave-history-branch-sub'>{l.branch}</div>
                        </td>
                        <td>{l.department || '—'}</td>
                        <td>
                          <span>{l.leave_type_name || '—'}</span>
                          {l.is_extra && <span className='badge badge-red ml-6'>Extra</span>}
                        </td>
                        <td>
                          {formatDate(l.start_date, user?.date_format)} → {formatDate(l.end_date, user?.date_format)}
                        </td>
                        <td style={{ textAlign: 'center' }}>{l.days_requested}</td>
                        <td>{statusBadge(l.status)}</td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            className='btn btn-outline btn-xs'
                            onClick={(e) => { e.stopPropagation(); toggleExpand(l.id); }}
                          >
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </button>
                        </td>
                      </tr>

                      {}
                      {isExpanded && (
                        <tr>
                          <td colSpan='7' className='leave-detail-row'>
                            <div className='leave-detail-grid'>
                              {}
                              <div>
                                <h4 className='leave-detail-section-title'>Request Details</h4>
                                <div className='leave-detail-info-list'>
                                  <div>
                                    <span className='label'>Reason: </span>
                                    <span className='value'>"{l.reason}"</span>
                                  </div>
                                  {l.handover_to && (
                                    <div>
                                      <span className='label'>Handover Duty To: </span>
                                      <strong>{l.handover_to}</strong>
                                      {l.handover_notes && (
                                        <div className='leave-handover-note'>
                                          Note: {l.handover_notes}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                  <div className='leave-approval-review-flow'>
                                    <div className='leave-approval-flow-step'>
                                      <div className='step-title'>Step 1 (Dept Review)</div>
                                      <span className={`badge ${l.dept_head_status === 'APPROVED' ? 'badge-green' : l.dept_head_status === 'REJECTED' ? 'badge-red' : 'badge-amber'} step-badge`}>
                                        {l.dept_head_status}
                                      </span>
                                      {l.dept_head_name && <div className='step-reviewer'>By: {l.dept_head_name}</div>}
                                      {l.dept_head_note && <div className='step-note'>"{l.dept_head_note}"</div>}
                                    </div>
                                    <div className='leave-approval-flow-step'>
                                      <div className='step-title'>Step 2 (HR Review)</div>
                                      <span className={`badge ${l.hr_status === 'APPROVED' ? 'badge-green' : l.hr_status === 'REJECTED' ? 'badge-red' : 'badge-amber'} step-badge`}>
                                        {l.hr_status}
                                      </span>
                                      {l.hr_reviewer_name && <div className='step-reviewer'>By: {l.hr_reviewer_name}</div>}
                                      {renderNoteAndDeduction(l.hr_note)}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {}
                              <div>
                                {reviewable ? (
                                  <div className='leave-review-form-wrap'>
                                    <h4 className='leave-detail-section-title'>
                                      {['PENDING', 'CANCELLATION_PENDING'].includes(l.status) ? 'Step 1: Department Head Review' : 'Step 2: HR Final Review'}
                                    </h4>
                                    <div className='input-group mb-12'>
                                      <label className='input-label'>Review Notes / Comments</label>
                                      <div className='leave-review-textarea-wrap'>
                                        <textarea
                                          className='input'
                                          rows='2'
                                          placeholder='Enter comments (required for rejection, optional for approval)...'
                                          value={reviewNote}
                                          onChange={(e) => setReviewNote(e.target.value)}
                                        />
                                        <MessageSquare size={14} className='leave-review-textarea-icon' />
                                      </div>
                                    </div>
                                    <div className='leave-actions-btn-group'>
                                      <button
                                        className='btn btn-success btn-sm'
                                        disabled={submitting}
                                        onClick={() => handleApproveClick(l)}
                                      >
                                        Approve
                                      </button>
                                      <button
                                        className='btn btn-danger btn-sm'
                                        disabled={submitting}
                                        onClick={() => handleRejectClick(l)}
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div>
                                    {l.status === 'APPROVED' && (user?.role === 'HR' || ['ADMIN', 'SUPER_ADMIN'].includes(user?.role)) ? (
                                      <div className='leave-cancel-approved-card'>
                                        <div className='leave-cancel-approved-header'>
                                          <AlertCircle size={16} className='leave-cancel-approved-icon' />
                                          <h4 className='leave-cancel-approved-title'>Cancel Approved Leave</h4>
                                        </div>
                                        <p className='leave-cancel-approved-desc'>
                                          As HR/Admin, you can cancel this approved leave request. This action will mark it as cancelled and restore the employee's leave balance.
                                        </p>
                                        <button
                                          className='leave-cancel-approved-btn'
                                          disabled={submitting}
                                          onClick={() => handleCancelApprovedClick(l)}
                                        >
                                          Cancel Leave
                                        </button>
                                      </div>
                                    ) : (
                                      <div className='leave-history-step-wait'>
                                        <Info size={16} />
                                        <span>
                                          {l.status === 'APPROVED' || l.status === 'REJECTED' || l.status === 'CANCELLED'
                                            ? 'This request has been finalized.'
                                            : 'You do not have permission to review this request at the current stage.'}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })}
                {list.length === 0 && (
                  <tr>
                    <td colSpan='7' className='p-12 text-muted' style={{ textAlign: 'center' }}>
                      No leave requests found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        type={confirmModal.type}
      />
    </DashboardLayout>
  )
}
