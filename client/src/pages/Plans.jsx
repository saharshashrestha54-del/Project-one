import DashboardLayout from '../components/layout/DashboardLayout'
import { CheckCircle2, Shield, Zap, Sparkles } from 'lucide-react'

function Plans() {
  const plans = [
    {
      name: 'Lite',
      price: '2,500',
      description: 'Perfect for small businesses getting started with digital payroll.',
      icon: <Shield size={24} color="#A78BFA" />,
      features: [
        'Up to 50 Employees',
        'Basic Employee Management',
        'Monthly Payroll Slip Generation',
        'Standard Email Support',
        'Basic Tax Calculation'
      ]
    },
    {
      name: 'Pro',
      price: '15,000',
      description: 'Advanced features for growing companies that need automation.',
      icon: <Zap size={24} color="#FCD34D" />,
      isPopular: true,
      features: [
        'Up to 500 Employees',
        'Advanced Employee Management',
        'Manage Multiple Tenants',
        'Bank Integration for Payments',
        'Leave Management System',
        'Priority 24/7 Support'
      ]
    },
    {
      name: 'Master',
      price: '25,000',
      description: 'Enterprise-grade solution for large organizations with complex needs.',
      icon: <Sparkles size={24} color="#34D399" />,
      features: [
        'Unlimited Employees',
        'Enterprise Employee Management',
        'Manage Multiple Tenants',
        'Advanced Bank Integration (Multiple Banks)',
        'Leave & Attendance Management',
        'Custom Reporting & Analytics',
        'Dedicated Account Manager'
      ]
    }
  ]

  return (
    <DashboardLayout>
      <div className='topbar'>
        <div className='topbar-title'>Subscription Plans</div>
      </div>

      <div className='page-content max-w-1100 margin-auto'>
        
        <div className='plans-header'>
          <h1 className='plans-title'>Choose Your Plan</h1>
          <p className='plans-desc'>
            Scale your payroll operations seamlessly. Upgrade anytime as your company grows and requires more advanced integrations.
          </p>
        </div>

        <div className='grid-3 gap-24'>
          {plans.map((plan, index) => (
            <div 
              key={index} 
              className={`card plans-card-base ${plan.isPopular ? 'plans-card-popular' : 'plans-card-standard'}`}
            >
              {plan.isPopular && (
                <div className='plans-popular-badge'>
                  Most Popular
                </div>
              )}

              <div className='plans-card-header-row'>
                <div className='plans-card-icon-container'>
                  {plan.icon}
                </div>
                <h2 className='plans-card-title-text'>{plan.name}</h2>
              </div>

              <p className='plans-card-description-text'>
                {plan.description}
              </p>

              <div className='plans-card-price-section'>
                <span className='plans-card-price-amount'>
                  NRS {plan.price}
                </span>
                <span className='plans-card-price-period-text'>/month</span>
              </div>

              <div className='plans-card-features-container'>
                {plan.features.map((feature, fIndex) => (
                  <div key={fIndex} className='plans-card-feature-row'>
                    <CheckCircle2 size={18} color={plan.isPopular ? 'var(--gold)' : 'var(--violet2)'} className='plans-card-feature-icon' />
                    <span className='plans-card-feature-label'>{feature}</span>
                  </div>
                ))}
              </div>

              <button 
                className={`btn plans-card-cta-btn ${plan.isPopular ? 'btn-gold' : 'btn-outline'}`}
              >
                {plan.name === 'Master' ? 'Contact Sales' : 'Upgrade to ' + plan.name}
              </button>
            </div>
          ))}
        </div>

      </div>
    </DashboardLayout>
  )
}

export default Plans