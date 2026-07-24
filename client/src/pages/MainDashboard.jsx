import { useNavigate } from 'react-router-dom'

const SERVICES = [
  {
    title: 'Payroll Automation',
    description: 'Process payroll in minutes with built-in salary, tax, and deduction automation.',
    badge: 'Core'
  },
  {
    title: 'Leave Management',
    description: 'Track leave requests, approvals, and balances for every employee.',
    badge: 'HR'
  },
  {
    title: 'Payslip Delivery',
    description: 'Generate and distribute digital payslips with secure access.',
    badge: 'Easy'
  },
  {
    title: 'Analytics & Reports',
    description: 'Monitor workforce spend, tax summaries, and payroll health at a glance.',
    badge: 'Insight'
  }
]

const PLANS = [
  {
    name: 'Lite',
    price: 'NRs 299',
    description: 'Ideal for small teams and startups.',
    features: ['Up to 10 employees', 'Basic payroll run', 'Email support'],
    tier: 'Lite'
  },
  {
    name: 'Pro',
    price: 'NRs 799',
    description: 'Best for growing businesses with advanced needs.',
    features: ['Up to 50 employees', 'Leave tracking', 'Priority support'],
    tier: 'Pro',
    featured: true
  },
  {
    name: 'Master',
    price: 'NRs 1,499',
    description: 'Complete payroll suite for enterprise-grade operations.',
    features: ['Unlimited employees', 'Full reports', 'Dedicated success manager'],
    tier: 'Master'
  }
]

function MainDashboard() {
  const navigate = useNavigate()

  const scrollToSection = (e, id) => {
    e.preventDefault()
    const element = document.getElementById(id)
    if (element) {
      const yOffset = -80
      const y = element.getBoundingClientRect().top + window.scrollY + yOffset
      window.scrollTo({ top: y, behavior: 'smooth' })
    }
  }

  return (
    <div className='main-landing'>
      <nav className='landing-nav'>
        <div className='logo'>
          <div className='logo-mark'>M</div>
          <span className='logo-text'>Mercury Payroll</span>
        </div>
        <div className='nav-links'>
          <a href='#modules' onClick={(e) => scrollToSection(e, 'modules')}>Modules</a>
          <a href='#pricing' onClick={(e) => scrollToSection(e, 'pricing')}>Plans</a>
          <a href='#launch' className='nav-link-button'>Launch App</a>
        </div>
        <div className='nav-btns'>
          <button className='btn btn-outline' onClick={() => navigate('/login')}>Demo</button>
          <button className='btn btn-gold' onClick={() => navigate('/register')}>Get Started</button>
        </div>
      </nav>

      <section className='hero'>
        <div className='hero-bg'>
          <div className='orb orb1'></div>
          <div className='orb orb2'></div>
          <div className='orb orb3'></div>
          <div className='grid-bg'></div>
        </div>
        <div className='hero-content'>
          <div className='hero-badge fade-in'><div className='pulse'></div>Nepal's #1 Payroll Software · FY 2081/82 Ready</div>
          <h1 className='fade-in delay-1'><span className='gold-text'>Mercury Payroll</span> Pvt. Ltd.</h1>
          <p className='hero-sub fade-in delay-2'>Complete payroll, TDS, SSF, CIT & PF management built for Nepal. 12 powerful modules ready to launch.</p>
          <div className='hero-actions fade-in delay-3'>
            <button className='btn btn-gold btn-lg' onClick={() => navigate('/login')}>🚀 Launch App</button>
            <a href='#modules' className='btn btn-outline btn-lg' onClick={(e) => scrollToSection(e, 'modules')}>Browse Modules</a>
          </div>
          <div className='trust-row fade-in'>
            <span>✦ BS Calendar support</span>
            <div className='trust-dot'></div>
            <span>✦ IRD TDS compliant</span>
            <div className='trust-dot'></div>
            <span>✦ SSF · PF · CIT built-in</span>
            <div className='trust-dot'></div>
            <span>✦ eSewa · Khalti · NCHL</span>
          </div>
        </div>
      </section>

      <div className='stats-bar'>
        <div className='stat-item'><div className='stat-num'>12</div><div className='stat-lbl'>Modules built</div></div>
        <div className='stat-div'></div>
        <div className='stat-item'><div className='stat-num'>100%</div><div className='stat-lbl'>IRD compliant</div></div>
        <div className='stat-div'></div>
        <div className='stat-item'><div className='stat-num'>3</div><div className='stat-lbl'>Payment gateways</div></div>
        <div className='stat-div'></div>
        <div className='stat-item'><div className='stat-num'>Nepal</div><div className='stat-lbl'>First design</div></div>
        <div className='stat-div'></div>
        <div className='stat-item'><div className='stat-num'>SaaS</div><div className='stat-lbl'>Multi-company</div></div>
      </div>

      <section className='modules-section' id='modules'>
        <div className='section-label'>All modules</div>
        <div className='section-title'>Everything you need</div>
        <div className='section-sub'>12 fully built modules — click any card to explore the platform.</div>

        <div className='modules-grid'>
          {SERVICES.map((service, index) => (
            <a key={service.title} href='#pricing' className={`module-card mc-${['violet','gold','cyan','green'][index % 4]}`} onClick={(e) => scrollToSection(e, 'pricing')}>
              <div className={`module-icon mi-${['violet','gold','cyan','green'][index % 4]}`}>
                {['💰','🌐','📄','📊'][index % 4]}
              </div>
              <div className='module-title'>{service.title}</div>
              <div className='module-desc'>{service.description}</div>
              <div className='module-tags'><span className='mtag'>Dashboard</span><span className='mtag'>Payroll</span><span className='mtag'>Reports</span></div>
              <div className='module-link'>Open module</div>
            </a>
          ))}
        </div>
      </section>

      <section className='plan-section' id='pricing'>
        <div className='section-label'>Pricing plans</div>
        <div className='section-title'>Lite, Pro, Master</div>
        <div className='section-sub'>Flexible packages for every business size and growth stage.</div>

        <div className='plan-grid'>
          {PLANS.map((plan) => (
            <div 
              key={plan.name} 
              className={`plan-card${plan.featured ? ' plan-card-featured' : ''} plan-card-${plan.name.toLowerCase()} cursor-pointer`}
              onClick={() => navigate('/register')}
            >
              <div className='plan-head'>
                <div className='plan-tier'>{plan.name}</div>
                {plan.featured && <div className='plan-pill'>Popular</div>}
              </div>
              <div className='plan-price'>{plan.price}</div>
              <p className='plan-desc'>{plan.description}</p>
              <div className='plan-features'>
                {plan.features.map((feature) => (
                  <div key={feature} className='plan-feature'>{feature}</div>
                ))}
              </div>
              <button className='btn btn-gold btn-sm' onClick={(e) => { e.stopPropagation(); navigate('/register'); }}>Choose {plan.name}</button>
            </div>
          ))}
        </div>
      </section>

<footer className='landing-footer'>
        <div>
          <div className='landing-footer-logo-row'>
            <div className='logo-mark landing-footer-logo-mark'>M</div>
            <span className='landing-footer-company-name'>Mercury Payroll Pvt. Ltd.</span>
          </div>
          <p>© 2082 Mercury Payroll Pvt. Ltd. · Kathmandu, Nepal · PAN: 605-XXX-XXX</p>
        </div>
        <div className='links'>
          <a href='#modules' onClick={(e) => scrollToSection(e, 'modules')}>Modules</a>
          <a href='#launch'>API Docs</a>
          <a href='#launch'>Launch App</a>
        </div>
      </footer>
    </div>
  )
}

export default MainDashboard
