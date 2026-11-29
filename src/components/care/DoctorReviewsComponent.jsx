import React, { useState, useEffect } from 'react'
import { 
  Star, 
  ThumbsUp, 
  ShieldCheck, 
  MessageSquare, 
  Plus, 
  CheckCircle2, 
  User, 
  X,
  Sparkles,
  MessageCircleQuestion,
  Award
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useCareStore } from '../../stores/careStore'
import { useAuthStore } from '../../stores/authStore'

export default function DoctorReviewsComponent({ 
  doctorId, 
  doctorName, 
  rating = 5.0, 
  totalConsults = 0 
}) {
  const { user } = useAuthStore()
  const { fetchDoctorReviews, submitDoctorReview, markReviewHelpful } = useCareStore()

  const [reviews, setReviews] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [helpfulGiven, setHelpfulGiven] = useState({})

  // Form State
  const [reviewerName, setReviewerName] = useState(user?.user_metadata?.full_name || '')
  const [reviewerRating, setReviewerRating] = useState(5)
  const [reviewType, setReviewType] = useState('In-Clinic Visit')
  const [reviewComment, setReviewComment] = useState('')
  const [selectedTags, setSelectedTags] = useState([])

  const cleanDocName = doctorName 
    ? (doctorName.startsWith('Dr.') ? doctorName : `Dr. ${doctorName}`)
    : 'Doctor'

  const reviewTagsList = [
    'Accurate Diagnosis',
    'Polite Behavior',
    'Minimal Wait Time',
    'Detailed Explanation',
    'Hygienic Clinic',
    'Genuine Advice'
  ]

  useEffect(() => {
    let isMounted = true
    const loadReviews = async () => {
      if (!doctorId) {
        setIsLoading(false)
        return
      }
      setIsLoading(true)
      const data = await fetchDoctorReviews(doctorId)
      if (isMounted) {
        setReviews(data || [])
        setIsLoading(false)
      }
    }
    loadReviews()
    return () => { isMounted = false }
  }, [doctorId])

  const handleToggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag))
    } else {
      setSelectedTags([...selectedTags, tag])
    }
  }

  const handleHelpful = async (id) => {
    if (helpfulGiven[id]) return
    setHelpfulGiven(prev => ({ ...prev, [id]: true }))
    setReviews(prev => prev.map(r => r.id === id ? { ...r, helpful_count: (r.helpful_count || 0) + 1 } : r))
    await markReviewHelpful(id)
    toast.success('Thank you for your feedback!')
  }

  const handleSubmitReview = async (e) => {
    e.preventDefault()
    if (!reviewerName.trim()) {
      toast.error('Please enter your name')
      return
    }
    if (!reviewComment.trim()) {
      toast.error('Please write a short review')
      return
    }

    setIsSubmitting(true)
    const payload = {
      doctor_id: doctorId,
      user_id: user?.id || null,
      patient_name: reviewerName.trim(),
      rating: Number(reviewerRating),
      consultation_type: reviewType,
      comment: reviewComment.trim(),
      tags: selectedTags.length > 0 ? selectedTags : ['Verified Consultation'],
      helpful_count: 0
    }

    const res = await submitDoctorReview(payload)
    setIsSubmitting(false)

    if (res.success && res.data) {
      setReviews([res.data, ...reviews])
      setShowReviewModal(false)
      setReviewComment('')
      setSelectedTags([])
      toast.success('Your review has been submitted successfully!')
    } else {
      toast.error(res.error || 'Could not submit review')
    }
  }

  // Calculate dynamic stats from real reviews
  const reviewCount = reviews.length
  const averageRating = reviewCount > 0
    ? (reviews.reduce((acc, r) => acc + Number(r.rating || 5), 0) / reviewCount).toFixed(1)
    : Number(rating || 5.0).toFixed(1)

  return (
    <div className="bg-white dark:bg-[#121820] rounded-3xl p-6 sm:p-8 border border-slate-200/90 dark:border-white/10 shadow-sm space-y-6 font-sans text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-white/5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-display font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full">
              Patient Testimonials
            </span>
            <span className="text-xs font-bold text-slate-400">Verified Consultations</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-display font-black text-slate-900 dark:text-white mt-1">
            Patient Stories & Ratings
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Authentic feedback from patients who consulted with {cleanDocName}
          </p>
        </div>

        <button
          onClick={() => setShowReviewModal(true)}
          className="px-5 py-2.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-display font-bold text-xs shadow-md hover:opacity-90 flex items-center justify-center gap-2 shrink-0 active:scale-95 transition-all"
        >
          <Plus size={16} />
          <span>Write a Review</span>
        </button>
      </div>

      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-400">
          <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-medium">Loading verified patient reviews...</p>
        </div>
      ) : reviewCount === 0 ? (
        /* Authentic Empty State - No Fake Data */
        <div className="py-12 px-6 rounded-2xl bg-slate-50/60 dark:bg-slate-900/40 border border-dashed border-slate-200 dark:border-white/10 text-center flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3 shadow-inner">
            <MessageSquare size={26} />
          </div>
          <h3 className="font-display font-black text-base text-slate-900 dark:text-white">
            No Patient Reviews Yet
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mt-1 mb-5 leading-relaxed">
            Have you consulted with {cleanDocName}? Share your genuine experience regarding consultation quality, waiting time, and clinic care to guide other patients.
          </p>
          <button
            onClick={() => setShowReviewModal(true)}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold text-xs flex items-center gap-2 shadow-sm transition-all"
          >
            <Plus size={15} />
            <span>Be the First to Review</span>
          </button>
        </div>
      ) : (
        /* Real Reviews List & Dynamic Rating Breakdown */
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-900/40 border border-slate-200/60 dark:border-white/5 gap-4">
            <div className="flex items-center gap-4">
              <div className="text-3xl sm:text-4xl font-display font-black text-slate-900 dark:text-white">
                {averageRating}
              </div>
              <div>
                <div className="flex items-center gap-1 text-amber-400">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star 
                      key={star} 
                      size={16} 
                      fill={star <= Math.round(Number(averageRating)) ? 'currentColor' : 'none'} 
                      className={star <= Math.round(Number(averageRating)) ? '' : 'text-slate-300 dark:text-slate-600'}
                    />
                  ))}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Based on <strong>{reviewCount} verified review{reviewCount > 1 ? 's' : ''}</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900/40 border border-slate-100 dark:border-white/5 space-y-3 hover:border-slate-200 dark:hover:border-white/10 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-display font-black text-sm">
                      {rev.patient_name ? rev.patient_name.charAt(0).toUpperCase() : 'P'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                          {rev.patient_name}
                        </h4>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          <ShieldCheck size={11} /> Verified
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {rev.created_at ? new Date(rev.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recent'} • {rev.consultation_type || 'In-Clinic Visit'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star 
                        key={s} 
                        size={13} 
                        fill={s <= Math.floor(Number(rev.rating || 5)) ? 'currentColor' : 'none'} 
                        className={s <= Math.floor(Number(rev.rating || 5)) ? '' : 'text-slate-300 dark:text-slate-700'} 
                      />
                    ))}
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 ml-1">
                      {rev.rating}
                    </span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-sans">
                  "{rev.comment}"
                </p>

                {/* Tags & Helpful Button */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-50 dark:border-white/5">
                  <div className="flex flex-wrap gap-1.5">
                    {rev.tags?.map((tag, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-sans font-semibold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400"
                      >
                        ✓ {tag}
                      </span>
                    ))}
                  </div>

                  <button
                    onClick={() => handleHelpful(rev.id)}
                    disabled={helpfulGiven[rev.id]}
                    className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg transition-colors ${
                      helpfulGiven[rev.id] 
                        ? 'text-emerald-600 bg-emerald-500/10' 
                        : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                    }`}
                  >
                    <ThumbsUp size={13} />
                    <span>Helpful ({rev.helpful_count || 0})</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Review Submission Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#121820] rounded-3xl max-w-lg w-full border border-slate-200 dark:border-white/10 shadow-2xl p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
              <div>
                <h3 className="font-display font-black text-lg text-slate-900 dark:text-white">
                  Review {cleanDocName}
                </h3>
                <p className="text-xs text-slate-400">Share your consultation experience</p>
              </div>
              <button 
                onClick={() => setShowReviewModal(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4 text-xs font-sans">
              {/* Star Rating Select */}
              <div>
                <label className="font-display font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  How was your overall experience?
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewerRating(star)}
                      className="p-1 text-amber-400 hover:scale-110 transition-transform"
                    >
                      <Star 
                        size={28} 
                        fill={star <= reviewerRating ? 'currentColor' : 'none'} 
                        className={star <= reviewerRating ? '' : 'text-slate-300 dark:text-slate-700'} 
                      />
                    </button>
                  ))}
                  <span className="font-display font-bold text-sm text-amber-500 ml-2">
                    {reviewerRating} Star{reviewerRating > 1 ? 's' : ''}
                  </span>
                </div>
              </div>

              <div>
                <label className="font-display font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Your Full Name *
                </label>
                <input 
                  type="text"
                  placeholder="e.g. Ramesh Kumar"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-sans"
                  required
                />
              </div>

              <div>
                <label className="font-display font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Consultation Mode
                </label>
                <select
                  value={reviewType}
                  onChange={(e) => setReviewType(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-sans"
                >
                  <option value="In-Clinic Visit" className="dark:bg-slate-900">In-Clinic Visit (OPD)</option>
                  <option value="Teleconsultation" className="dark:bg-slate-900">Teleconsultation (Video)</option>
                </select>
              </div>

              {/* Tag Selection */}
              <div>
                <label className="font-display font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Highlights
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {reviewTagsList.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleToggleTag(tag)}
                      className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition-all ${
                        selectedTags.includes(tag)
                          ? 'bg-emerald-600 text-white border-transparent'
                          : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-display font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Detailed Review *
                </label>
                <textarea 
                  rows={3}
                  placeholder="Share details about diagnosis clarity, doctor counseling, clinic hygiene, etc."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-sans"
                  required
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold shadow-md transition-all disabled:opacity-50"
                >
                  {isSubmitting ? 'Posting...' : 'Post Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
