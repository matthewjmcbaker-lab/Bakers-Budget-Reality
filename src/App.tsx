
import { useEffect, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import './App.css'
import { supabase } from './lib/supabaseClient'

const money = (amount: number) =>
  new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    maximumFractionDigits: 0,
  }).format(amount)

const getToday = () => {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const formatDate = (date: string) => {
  if (!date) return ''

  return new Intl.DateTimeFormat('en-AU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(`${date}T00:00:00`))
}
const BUDGET_START_DATE = '2026-12-10'
const FORTNIGHTLY_ALLOWANCE = 850

const addDays = (date: string, days: number) => {
  const result = new Date(`${date}T00:00:00`)
  result.setDate(result.getDate() + days)

  const year = result.getFullYear()
  const month = String(result.getMonth() + 1).padStart(2, '0')
  const day = String(result.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const daysBetween = (start: string, end: string) => {
  const startParts = start.split('-').map(Number)
  const endParts = end.split('-').map(Number)

  const startUTC = Date.UTC(startParts[0], startParts[1] - 1, startParts[2])
  const endUTC = Date.UTC(endParts[0], endParts[1] - 1, endParts[2])

  return Math.floor((endUTC - startUTC) / 86400000)
}
const navigation = [
  { icon: '⌂', label: 'Dashboard' },
  { icon: '▣', label: 'Accounts' },
  { icon: '↔', label: 'Transactions' },
  { icon: '▤', label: 'Budgets' },
  { icon: '◎', label: 'Goals & Savings' },
  { icon: '◈', label: 'Debt Manager' },
  { icon: '⌁', label: 'Future Planner' },
  { icon: '↗', label: 'Investments' },
  { icon: '⇅', label: 'Backup & Restore' },
]

const categoryStyles: Record<string, { color: string; icon: string }> = {
  Groceries: { color: '#239b75', icon: '🛒' },
  Fuel: { color: '#e49a32', icon: '🚗' },
  Rent: { color: '#527fce', icon: '🏠' },
  'Personal loan': { color: '#9066bd', icon: '💳' },
  Electricity: { color: '#d4a52e', icon: '💡' },
  Gas: { color: '#d47b43', icon: '🔥' },
  Water: { color: '#399ac5', icon: '💧' },
  Internet: { color: '#6878bb', icon: '🌐' },
  'Mobile phones': { color: '#788b9d', icon: '📱' },
  'Car insurance': { color: '#bd6b72', icon: '🚘' },
  'Car registration': { color: '#a77a50', icon: '🚙' },
  Subscriptions: { color: '#9670bd', icon: '📺' },
  Other: { color: '#89958f', icon: '📦' },
}

const accountGroups = [
  {
    name: 'ING',
    subtitle: 'Household banking',
    accounts: [
      { name: 'Salaries & Loans', purpose: 'Income and loan repayments', icon: '💰' },
      { name: 'Bills & Utilities', purpose: 'Direct debits and household bills', icon: '🏠' },
      { name: 'Long Term Savings', purpose: 'Family savings', icon: '🌱' },
      { name: 'Overflow Account', purpose: 'Financial buffer', icon: '🛡️' },
      { name: 'Kids Long Term Savings', purpose: 'Children’s future savings', icon: '⭐' },
    ],
  },
  {
    name: 'Westpac',
    subtitle: 'Everyday banking',
    accounts: [
      { name: 'Everyday Spendings', purpose: 'Groceries, fuel and daily spending', icon: '🛒' },
    ],
  },
]

const otherAssets = [
  { name: 'Cash Savings', purpose: 'Physical cash reserves', icon: '💵' },
  { name: 'Gold Bullion', purpose: 'Physical gold holdings', icon: '🥇' },
  { name: 'Silver Bullion', purpose: 'Physical silver holdings', icon: '🥈' },
]

const bankAccounts = accountGroups.flatMap((group) =>
  group.accounts.map((account) => account.name)
)

const transactionCategories = [
  'Groceries',
  'Fuel',
  'Rent',
  'Personal loan',
  'Electricity',
  'Gas',
  'Water',
  'Internet',
  'Mobile phones',
  'Car insurance',
  'Car registration',
  'Subscriptions',
  'Wages',
  'Board',
  'Child support',
  'Other',
]

type Transaction = {
  id: number
  date: string
  description: string
  type: 'Income' | 'Expense' | 'Transfer'
  category: string
  amount: number
  account: string
  destination?: string
}

type SavingsGoal = {
  id: number
  name: string
  target: number
  saved: number
  targetDate: string
}

type Debt = {
  id: number
  name: string
  lender: string
  balance: number
  interestRate: number | null
  repaymentAmount: number
  repaymentFrequency: 'Weekly' | 'Fortnightly' | 'Monthly'
  nextPaymentDate: string
}

type FuturePlan = {
  startingBalance: number
  contributionAmount: number
  contributionFrequency: 'Weekly' | 'Fortnightly' | 'Monthly'
  years: number
  annualReturn: number
}

type Investment = {
  id: number
  name: string
  assetType:
    | 'Gold Bullion'
    | 'Silver Bullion'
    | 'Platinum Bullion'
    | 'Shares'
    | 'ETFs'
    | 'Cryptocurrency'
    | 'Other'
  ownership: 'Personal' | 'SMSF'
  quantity: number
  purchaseCost: number
  currentValue: number
}

type BackupData = {
  format: 'bakers-budget-reality-backup'
  version: 1
  exportedAt: string
  data: {
    balances: Record<string, string>
    transactions: Transaction[]
    goals: SavingsGoal[]
    debts: Debt[]
    futurePlan: FuturePlan
    investments: Investment[]
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const isValidBackup = (value: unknown): value is BackupData => {
  if (
    !isObject(value) ||
    value.format !== 'bakers-budget-reality-backup' ||
    value.version !== 1 ||
    typeof value.exportedAt !== 'string' ||
    !isObject(value.data)
  ) {
    return false
  }

  const data = value.data

  const validFrequency = (frequency: unknown) =>
    frequency === 'Weekly' ||
    frequency === 'Fortnightly' ||
    frequency === 'Monthly'

  const validTransaction = (item: unknown) =>
    isObject(item) &&
    isFiniteNumber(item.id) &&
    typeof item.date === 'string' &&
    typeof item.description === 'string' &&
    (item.type === 'Income' ||
      item.type === 'Expense' ||
      item.type === 'Transfer') &&
    typeof item.category === 'string' &&
    isFiniteNumber(item.amount) &&
    typeof item.account === 'string' &&
    (item.destination === undefined ||
      typeof item.destination === 'string')

  const validGoal = (item: unknown) =>
    isObject(item) &&
    isFiniteNumber(item.id) &&
    typeof item.name === 'string' &&
    isFiniteNumber(item.target) &&
    isFiniteNumber(item.saved) &&
    typeof item.targetDate === 'string'

  const validDebt = (item: unknown) =>
    isObject(item) &&
    isFiniteNumber(item.id) &&
    typeof item.name === 'string' &&
    typeof item.lender === 'string' &&
    isFiniteNumber(item.balance) &&
    (item.interestRate === null || isFiniteNumber(item.interestRate)) &&
    isFiniteNumber(item.repaymentAmount) &&
    validFrequency(item.repaymentFrequency) &&
    typeof item.nextPaymentDate === 'string'

  const validInvestment = (item: unknown) =>
    isObject(item) &&
    isFiniteNumber(item.id) &&
    typeof item.name === 'string' &&
    ['Gold Bullion', 'Silver Bullion', 'Platinum Bullion',
      'Shares', 'ETFs', 'Cryptocurrency', 'Other'].includes(
        item.assetType as string
      ) &&
    (item.ownership === 'Personal' || item.ownership === 'SMSF') &&
    isFiniteNumber(item.quantity) &&
    isFiniteNumber(item.purchaseCost) &&
    isFiniteNumber(item.currentValue)

  const plan = data.futurePlan

  if (
    !isObject(data.balances) ||
    !Object.values(data.balances).every(
      (amount) => typeof amount === 'string'
    ) ||
    !Array.isArray(data.transactions) ||
    !data.transactions.every(validTransaction) ||
    !Array.isArray(data.goals) ||
    !data.goals.every(validGoal) ||
    !Array.isArray(data.debts) ||
    !data.debts.every(validDebt) ||
    !Array.isArray(data.investments) ||
    !data.investments.every(validInvestment) ||
    !isObject(plan) ||
    !isFiniteNumber(plan.startingBalance) ||
    !isFiniteNumber(plan.contributionAmount) ||
    !validFrequency(plan.contributionFrequency) ||
    !isFiniteNumber(plan.years) ||
    !isFiniteNumber(plan.annualReturn)
  ) {
    return false
  }

  return true
}

function App() {
  const [active, setActive] = useState('Dashboard')

  const [balances, setBalances] = useState<Record<string, string>>(() => {
    try {
      const savedBalances = localStorage.getItem('bakers-budget-balances')
      return savedBalances ? JSON.parse(savedBalances) : {}
    } catch {
      return {}
    }
  })

    // SUPABASE AUTHENTICATION
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authSubmitting, setAuthSubmitting] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [authError, setAuthError] = useState('')

    // HOUSEHOLD CLOUD CONNECTION
  const [householdId, setHouseholdId] = useState<string | null>(null)
  const [householdRole, setHouseholdRole] = useState<string | null>(null)
  const [householdLoading, setHouseholdLoading] = useState(true)
  const [householdSubmitting, setHouseholdSubmitting] = useState(false)
  const [householdError, setHouseholdError] = useState('')
  const [householdReady, setHouseholdReady] = useState(false)
  const [cloudSyncReady, setCloudSyncReady] = useState(false)
  const HOUSEHOLD_NAME = 'Matt & Jazy'
    // HOUSEHOLD INVITATION
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteLoading, setInviteLoading] = useState(false)
  const [inviteLink, setInviteLink] = useState('')

  // Check for an existing login and listen for authentication changes
  useEffect(() => {
    let isMounted = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setAuthLoading(false)
    })

    supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) return

      if (error) {
        setAuthError(error.message)
      }

      setSession(data.session)
      setAuthLoading(false)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  // CHECK WHETHER THE SIGNED-IN USER BELONGS TO A HOUSEHOLD
  useEffect(() => {
    let isMounted = true

    const checkHousehold = async () => {
      if (!session) {
        setHouseholdId(null)
        setHouseholdReady(false)
        setHouseholdLoading(false)
        setCloudSyncReady(false)
        return
      }

      setHouseholdLoading(true)
      setCloudSyncReady(false)
      setHouseholdError('')

      try {
        const {
          data: membership,
          error: membershipError,
        } = await supabase
          .from('household_members')
          .select('household_id, role')
          .eq('user_id', session.user.id)
          .maybeSingle()

        if (membershipError) {
          throw membershipError
        }

               let householdIdToLoad = membership?.household_id

        // ACCEPT AN INVITATION IF ONE IS PRESENT
        if (!householdIdToLoad) {
          const inviteToken = new URLSearchParams(
            window.location.search
          ).get('invite')

          if (inviteToken) {
            const { data: joinedHouseholdId, error: inviteError } =
              await supabase.rpc('accept_household_invitation', {
                p_token: inviteToken,
              })

            if (inviteError) {
              throw inviteError
            }

            if (!joinedHouseholdId) {
              throw new Error('Unable to join the household.')
            }

            householdIdToLoad = joinedHouseholdId

            window.history.replaceState(
              {},
              '',
              window.location.pathname
            )
          }
        }

        if (!householdIdToLoad) {
          if (isMounted) {
            setHouseholdId(null)
            setHouseholdReady(false)
          }
          return
        }

        const { data: householdData, error: dataError } =
          await supabase
            .from('household_app_data')
            .select('data')
            .eq('household_id', householdIdToLoad)
            .maybeSingle()

        if (dataError) {
          throw dataError
        }

        if (!householdData) {
          throw new Error('Household data could not be found.')
        }

        const cloudData = householdData.data as {
          balances: typeof balances
          transactions: typeof transactions
          goals: typeof goals
          debts: typeof debts
          futurePlan: typeof futurePlan
          investments: typeof investments
        }

        if (
          !cloudData ||
          !cloudData.balances ||
          !cloudData.transactions ||
          !cloudData.goals ||
          !cloudData.debts ||
          !cloudData.futurePlan ||
          !cloudData.investments
        ) {
          throw new Error('The household data is incomplete.')
        }

        if (isMounted) {
          setBalances(cloudData.balances)
          setTransactions(cloudData.transactions)
          setGoals(cloudData.goals)
          setDebts(cloudData.debts)
          setFuturePlan(cloudData.futurePlan)
          setInvestments(cloudData.investments)

          setHouseholdId(householdIdToLoad)
          setHouseholdRole(
  membership?.role ?? 'member'
)
          setHouseholdReady(true)
          setCloudSyncReady(true)
        
        }
      } catch (error) {
        if (isMounted) {
          setHouseholdError(
            error instanceof Error
              ? error.message
              : 'Unable to check your household.'
          )
        }
      } finally {
        if (isMounted) {
          setHouseholdLoading(false)
        }
      }
    }

    checkHousehold()

    return () => {
      isMounted = false
    }
  }, [session])
  
  // Handle registration and login
  const handleAuthSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setAuthError('')
    setAuthMessage('')

    if (authMode === 'signup' && authPassword.length < 8) {
      setAuthError('Please use a password with at least 8 characters.')
      return
    }

    setAuthSubmitting(true)

    try {
      const email = authEmail.trim().toLowerCase()

      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: authPassword,
          options: {
  emailRedirectTo: `${window.location.origin}${window.location.pathname}${window.location.search}`,
},
        })

        if (error) throw error

        if (data.session) {
          setAuthMessage('Your account has been created and you are signed in.')
        } else {
          setAuthMessage(
            'Account created! Please check your email, confirm your address, then return here to sign in.'
          )
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password: authPassword,
        })

        if (error) throw error
      }
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setAuthSubmitting(false)
    }
  }

  // Sign out of the household app
  const handleSignOut = async () => {
    setAuthError('')

    const { error } = await supabase.auth.signOut()

    if (error) {
      setAuthError(error.message)
    } else {
      setActive('Dashboard')
    }
  }
  // CREATE A HOUSEHOLD INVITATION
  const handleCreateInvitation = async () => {
        if (householdRole !== 'owner') {
      setHouseholdError('Only the household owner can invite members.')
      return
    }
    if (!householdId || !inviteEmail.trim()) {
      setHouseholdError('Please enter an email address.')
      return
    }

    setInviteLoading(true)
    setHouseholdError('')
    setInviteLink('')

    try {
      const { data, error } = await supabase.rpc(
        'create_household_invitation',
        {
          p_household_id: householdId,
          p_email: inviteEmail.trim(),
        }
      )

      if (error) {
        throw error
      }

      if (!data) {
        throw new Error('Supabase did not return an invitation token.')
      }

      const link = `${window.location.origin}/?invite=${data}`

      setInviteLink(link)
    } catch (error) {
      setHouseholdError(
        error instanceof Error
          ? error.message
          : 'Unable to create invitation.'
      )
    } finally {
      setInviteLoading(false)
    }
  }
  // CREATE HOUSEHOLD AND TRANSFER EXISTING FINANCIAL DATA
  const handleCreateHousehold = async () => {
    setHouseholdSubmitting(true)
    setHouseholdError('')

    try {
      const { data, error } = await supabase.rpc(
        'create_household_with_initial_data',
        {
          p_name: HOUSEHOLD_NAME,
          p_data: {
            balances,
            transactions,
            goals,
            debts,
            futurePlan,
            investments,
          },
        }
      )

      if (error) {
        throw error
      }

      if (!data) {
        throw new Error('Supabase did not return a household ID.')
      }

      setHouseholdId(data)
      setHouseholdReady(true)
      setCloudSyncReady(true)
    } catch (error) {
      setHouseholdError(
        error instanceof Error
          ? error.message
          : 'Unable to create your household.'
      )
    } finally {
      setHouseholdSubmitting(false)
    }
  }

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const savedTransactions = localStorage.getItem('bakers-budget-transactions')
      return savedTransactions ? JSON.parse(savedTransactions) : []
    } catch {
      return []
    }
  })

  const [transactionDescription, setTransactionDescription] = useState('')
  const [transactionType, setTransactionType] =
    useState<Transaction['type']>('Expense')
  const [transactionCategory, setTransactionCategory] = useState('Groceries')
  const [transactionAmount, setTransactionAmount] = useState('')
  const [transactionDate, setTransactionDate] = useState(getToday())
  const [transactionAccount, setTransactionAccount] =
    useState('Everyday Spendings')
  const [destinationAccount, setDestinationAccount] =
    useState('Bills & Utilities')
  // SAVINGS GOALS
  const [goals, setGoals] = useState<SavingsGoal[]>(() => {
    try {
      const savedGoals = localStorage.getItem('bakers-budget-goals')
      return savedGoals ? JSON.parse(savedGoals) : []
    } catch {
      return []
    }
  })

  const [goalName, setGoalName] = useState('')
  const [goalTarget, setGoalTarget] = useState('')
  const [goalSaved, setGoalSaved] = useState('0')
  const [goalDate, setGoalDate] = useState('')
  // Save account balances automatically
  useEffect(() => {
    localStorage.setItem('bakers-budget-balances', JSON.stringify(balances))
  }, [balances])

    // DEBT MANAGER
  const [debts, setDebts] = useState<Debt[]>(() => {
    try {
      const savedDebts = localStorage.getItem('bakers-budget-debts')
      return savedDebts ? JSON.parse(savedDebts) : []
    } catch {
      return []
    }
  })

  const [debtName, setDebtName] = useState('')
  const [debtLender, setDebtLender] = useState('')
  const [debtBalance, setDebtBalance] = useState('')
  const [debtInterestRate, setDebtInterestRate] = useState('')
  const [debtRepaymentAmount, setDebtRepaymentAmount] = useState('0')
  const [debtRepaymentFrequency, setDebtRepaymentFrequency] =
    useState<Debt['repaymentFrequency']>('Monthly')
  const [debtNextPaymentDate, setDebtNextPaymentDate] = useState('')

    // FUTURE PLANNER SETTINGS
  const defaultFuturePlan: FuturePlan = {
    startingBalance: 0,
    contributionAmount: 200,
    contributionFrequency: 'Fortnightly',
    years: 5,
    annualReturn: 0,
  }

  const [futurePlan, setFuturePlan] = useState<FuturePlan>(() => {
    try {
      const savedPlan = localStorage.getItem('bakers-budget-future-plan')

      return savedPlan
        ? { ...defaultFuturePlan, ...JSON.parse(savedPlan) }
        : defaultFuturePlan
    } catch {
      return defaultFuturePlan
    }
  })

    // INVESTMENT REGISTER
  const [investments, setInvestments] = useState<Investment[]>(() => {
    try {
      const savedInvestments = localStorage.getItem('bakers-budget-investments')
      return savedInvestments ? JSON.parse(savedInvestments) : []
    } catch {
      return []
    }
  })

  const [investmentName, setInvestmentName] = useState('')
  const [investmentAssetType, setInvestmentAssetType] =
    useState<Investment['assetType']>('Gold Bullion')
  const [investmentOwnership, setInvestmentOwnership] =
    useState<Investment['ownership']>('Personal')
  const [investmentQuantity, setInvestmentQuantity] = useState('')
  const [investmentPurchaseCost, setInvestmentPurchaseCost] = useState('')
  const [investmentCurrentValue, setInvestmentCurrentValue] = useState('')

    // BACKUP & RESTORE CONTROLS
  const [backupFile, setBackupFile] = useState<File | null>(null)
  const [backupMessage, setBackupMessage] = useState('')

  // Save transactions automatically
  useEffect(() => {
    localStorage.setItem(
      'bakers-budget-transactions',
      JSON.stringify(transactions)
    )
  }, [transactions])

    // Save savings goals automatically
  useEffect(() => {
    localStorage.setItem('bakers-budget-goals', JSON.stringify(goals))
  }, [goals])

    // Save debts automatically
  useEffect(() => {
    localStorage.setItem('bakers-budget-debts', JSON.stringify(debts))
  }, [debts])

    // Save future planner settings automatically
  useEffect(() => {
    localStorage.setItem(
      'bakers-budget-future-plan',
      JSON.stringify(futurePlan)
    )
  }, [futurePlan])

    // Save investments automatically
  useEffect(() => {
    localStorage.setItem(
      'bakers-budget-investments',
      JSON.stringify(investments)
    )
  }, [investments])

  // AUTOMATICALLY SAVE HOUSEHOLD DATA TO SUPABASE
  useEffect(() => {
    if (!cloudSyncReady || !householdReady || !householdId) {
      return
    }

    const syncHouseholdData = async () => {
      const { error } = await supabase
        .from('household_app_data')
        .update({
          data: {
            balances,
            transactions,
            goals,
            debts,
            futurePlan,
            investments,
          },
          updated_at: new Date().toISOString(),
        })
        .eq('household_id', householdId)

      if (error) {
        setHouseholdError(
          `Cloud save failed: ${error.message}`
        )
      }
    }

    const timeoutId = window.setTimeout(() => {
      void syncHouseholdData()
    }, 500)

    return () => window.clearTimeout(timeoutId)
  }, [
    cloudSyncReady,
    householdReady,
    householdId,
    balances,
    transactions,
    goals,
    debts,
    futurePlan,
    investments,
  ])

  // Update a manually entered account balance
  const updateBalance = (name: string, value: string) => {
    setBalances((current) => ({
      ...current,
      [name]: value,
    }))
  }

    // Add a new savings goal
  const addGoal = () => {
    const target = Number(goalTarget)
    const saved = Number(goalSaved)

    if (
      !goalName.trim() ||
      !Number.isFinite(target) ||
      target <= 0 ||
      !Number.isFinite(saved) ||
      saved < 0
    ) {
      window.alert('Please enter a goal name and valid amounts.')
      return
    }

    const newGoal: SavingsGoal = {
      id: Date.now(),
      name: goalName.trim(),
      target,
      saved,
      targetDate: goalDate,
    }

    setGoals((current) => [newGoal, ...current])

    setGoalName('')
    setGoalTarget('')
    setGoalSaved('0')
    setGoalDate('')
  }

  // Update the amount saved towards a goal
  const updateGoalSaved = (id: number, value: string) => {
    const amount = Number(value)

    setGoals((current) =>
      current.map((goal) =>
        goal.id === id
          ? {
              ...goal,
              saved: Number.isFinite(amount) && amount >= 0 ? amount : 0,
            }
          : goal
      )
    )
  }

  // Delete a savings goal
  const deleteGoal = (id: number) => {
    const confirmed = window.confirm('Delete this savings goal?')

    if (confirmed) {
      setGoals((current) => current.filter((goal) => goal.id !== id))
    }
  }

    // Add a new debt
  const addDebt = () => {
    const balance = Number(debtBalance)
    const repaymentAmount = Number(debtRepaymentAmount)
    const interestRate =
      debtInterestRate.trim() === '' ? null : Number(debtInterestRate)

    if (!debtName.trim() || !debtLender.trim()) {
      window.alert('Please enter the debt name and lender.')
      return
    }

    if (!Number.isFinite(balance) || balance <= 0) {
      window.alert('Please enter a valid outstanding balance.')
      return
    }

    if (!Number.isFinite(repaymentAmount) || repaymentAmount < 0) {
      window.alert('Please enter a valid repayment amount.')
      return
    }

    if (
      interestRate !== null &&
      (!Number.isFinite(interestRate) || interestRate < 0)
    ) {
      window.alert('Please enter a valid interest rate.')
      return
    }

    const newDebt: Debt = {
      id: Date.now(),
      name: debtName.trim(),
      lender: debtLender.trim(),
      balance,
      interestRate,
      repaymentAmount,
      repaymentFrequency: debtRepaymentFrequency,
      nextPaymentDate: debtNextPaymentDate,
    }

    setDebts((current) => [newDebt, ...current])

    setDebtName('')
    setDebtLender('')
    setDebtBalance('')
    setDebtInterestRate('')
    setDebtRepaymentAmount('0')
    setDebtRepaymentFrequency('Monthly')
    setDebtNextPaymentDate('')
  }

  // Update an outstanding debt balance
  const updateDebtBalance = (id: number, value: string) => {
    const amount = value === '' ? 0 : Number(value)

    if (!Number.isFinite(amount) || amount < 0) return

    setDebts((current) =>
      current.map((debt) =>
        debt.id === id ? { ...debt, balance: amount } : debt
      )
    )
  }

  // Delete a debt
  const deleteDebt = (id: number) => {
    const confirmed = window.confirm('Are you sure you want to delete this debt?')

    if (confirmed) {
      setDebts((current) => current.filter((debt) => debt.id !== id))
    }
  }

    // Add a new investment
  const addInvestment = () => {
    const quantity = Number(investmentQuantity)
    const purchaseCost = Number(investmentPurchaseCost)
    const currentValue = Number(investmentCurrentValue)

    if (!investmentName.trim()) {
      window.alert('Please enter an investment name.')
      return
    }

    if (
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(purchaseCost) ||
      purchaseCost < 0 ||
      !Number.isFinite(currentValue) ||
      currentValue < 0
    ) {
      window.alert('Please enter valid investment amounts.')
      return
    }

    const newInvestment: Investment = {
      id: Date.now(),
      name: investmentName.trim(),
      assetType: investmentAssetType,
      ownership: investmentOwnership,
      quantity,
      purchaseCost,
      currentValue,
    }

    setInvestments((current) => [newInvestment, ...current])

    setInvestmentName('')
    setInvestmentQuantity('')
    setInvestmentPurchaseCost('')
    setInvestmentCurrentValue('')
  }

  // Update an investment's current valuation
  const updateInvestmentValue = (id: number, value: string) => {
    const amount = value === '' ? 0 : Number(value)

    if (!Number.isFinite(amount) || amount < 0) return

    setInvestments((current) =>
      current.map((investment) =>
        investment.id === id
          ? { ...investment, currentValue: amount }
          : investment
      )
    )
  }

  // Delete an investment
  const deleteInvestment = (id: number) => {
    const confirmed = window.confirm('Delete this investment?')

    if (confirmed) {
      setInvestments((current) =>
        current.filter((investment) => investment.id !== id)
      )
    }
  }
  
    // DOWNLOAD A HOUSEHOLD BACKUP
  const downloadBackup = () => {
    try {
      const backup: BackupData = {
        format: 'bakers-budget-reality-backup',
        version: 1,
        exportedAt: new Date().toISOString(),
        data: {
          balances,
          transactions,
          goals,
          debts,
          futurePlan,
          investments,
        },
      }

      const file = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: 'application/json' }
      )

      const downloadUrl = URL.createObjectURL(file)
      const link = document.createElement('a')

      link.href = downloadUrl
      link.download = `bakers-budget-backup-${getToday()}.json`

      document.body.appendChild(link)
      link.click()
      link.remove()

      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)

      setBackupMessage('Your household backup has been downloaded successfully.')
    } catch {
      setBackupMessage('Unable to create the backup. Please try again.')
    }
  }

  // RESTORE A PREVIOUS HOUSEHOLD BACKUP
  const restoreBackup = async () => {
    if (!backupFile) {
      setBackupMessage('Please select a backup file first.')
      return
    }

    try {
      const fileContents = await backupFile.text()
      const importedData: unknown = JSON.parse(fileContents)

      if (!isValidBackup(importedData)) {
        setBackupMessage(
          'This is not a valid Baker’s Budget Reality backup file.'
        )
        return
      }

      const confirmed = window.confirm(
        'WARNING: Restoring this backup will replace all currently saved account balances, transactions, goals, debts, Future Planner settings and investments. Are you sure you want to continue?'
      )

      if (!confirmed) return

      setBalances(importedData.data.balances)
      setTransactions(importedData.data.transactions)
      setGoals(importedData.data.goals)
      setDebts(importedData.data.debts)
      setFuturePlan(importedData.data.futurePlan)
      setInvestments(importedData.data.investments)

      setBackupFile(null)

      setBackupMessage(
        `Backup successfully restored. Backup date: ${new Date(
          importedData.exportedAt
        ).toLocaleString('en-AU')}`
      )
    } catch {
      setBackupMessage(
        'Unable to read this file. Please select a valid backup.'
      )
    }
  }

  // Add a new transaction
  const addTransaction = () => {
    const amount = Number(transactionAmount)

    if (!transactionDescription.trim() || !Number.isFinite(amount) || amount <= 0) {
      window.alert('Please enter a description and a valid amount.')
      return
    }

    if (!transactionDate) {
      window.alert('Please select a transaction date.')
      return
    }

    if (
      transactionType === 'Transfer' &&
      transactionAccount === destinationAccount
    ) {
      window.alert('Please choose two different accounts for a transfer.')
      return
    }

    const newTransaction: Transaction = {
      id: Date.now(),
      date: transactionDate,
      description: transactionDescription.trim(),
      type: transactionType,
      category: transactionCategory,
      amount,
      account: transactionAccount,
      ...(transactionType === 'Transfer'
        ? { destination: destinationAccount }
        : {}),
    }

    setTransactions((current) => [newTransaction, ...current])

    setBalances((current) => {
      const updated = { ...current }
      const sourceBalance = Number(updated[transactionAccount]) || 0

      if (transactionType === 'Income') {
        updated[transactionAccount] = String(sourceBalance + amount)
      } else {
        updated[transactionAccount] = String(sourceBalance - amount)
      }

      if (transactionType === 'Transfer') {
        const destinationBalance = Number(updated[destinationAccount]) || 0
        updated[destinationAccount] = String(destinationBalance + amount)
      }

      return updated
    })

    setTransactionDescription('')
    setTransactionAmount('')
    setTransactionDate(getToday())
  }

  // Delete a transaction and reverse its balance changes
  const deleteTransaction = (transaction: Transaction) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${transaction.description}"?`
    )

    if (!confirmed) return

    setBalances((current) => {
      const updated = { ...current }
      const sourceBalance = Number(updated[transaction.account]) || 0

      if (transaction.type === 'Income') {
        updated[transaction.account] = String(
          sourceBalance - transaction.amount
        )
      } else {
        updated[transaction.account] = String(
          sourceBalance + transaction.amount
        )
      }

      if (transaction.type === 'Transfer' && transaction.destination) {
        const destinationBalance =
          Number(updated[transaction.destination]) || 0

        updated[transaction.destination] = String(
          destinationBalance - transaction.amount
        )
      }

      return updated
    })

    setTransactions((current) =>
      current.filter((item) => item.id !== transaction.id)
    )
  }

  // Calculate this calendar month's transactions
  const currentMonth = getToday().slice(0, 7)

  const monthlyTransactions = transactions.filter(
    (transaction) => transaction.date.slice(0, 7) === currentMonth
  )

  // Income and expenses exclude internal account transfers
  const totalIncome = monthlyTransactions
    .filter((transaction) => transaction.type === 'Income')
    .reduce((total, transaction) => total + transaction.amount, 0)

  const totalExpenses = monthlyTransactions
    .filter((transaction) => transaction.type === 'Expense')
    .reduce((total, transaction) => total + transaction.amount, 0)

  // Track net movement into designated savings accounts
  const savingsAccounts = [
    'Long Term Savings',
    'Kids Long Term Savings',
    'Overflow Account',
  ]

  const savings = monthlyTransactions
    .filter((transaction) => transaction.type === 'Transfer')
    .reduce((total, transaction) => {
      const movedIntoSavings = savingsAccounts.includes(
        transaction.destination ?? ''
      )
        ? transaction.amount
        : 0

      const movedOutOfSavings = savingsAccounts.includes(transaction.account)
        ? transaction.amount
        : 0

      return total + movedIntoSavings - movedOutOfSavings
    }, 0)

  const remaining = totalIncome - totalExpenses - savings

  // Build spending categories from actual expense transactions
  const expenseTotals = monthlyTransactions
    .filter((transaction) => transaction.type === 'Expense')
    .reduce<Record<string, number>>((totals, transaction) => {
      totals[transaction.category] =
        (totals[transaction.category] || 0) + transaction.amount

      return totals
    }, {})

  const expenses = Object.entries(expenseTotals)
    .map(([category, amount]) => ({
      name: category,
      category: 'This month',
      amount,
      color: categoryStyles[category]?.color ?? '#89958f',
      icon: categoryStyles[category]?.icon ?? '📦',
    }))
    .sort((a, b) => b.amount - a.amount)
  // FORTNIGHTLY HOUSEHOLD SPENDING BUDGET

  const today = getToday()

  // Work out which Thursday-to-Wednesday budget period is current
  const daysFromBudgetStart = daysBetween(BUDGET_START_DATE, today)

  const currentBudgetPeriodIndex = Math.max(
    0,
    Math.floor(daysFromBudgetStart / 14)
  )

  const budgetPeriodStart = addDays(
    BUDGET_START_DATE,
    currentBudgetPeriodIndex * 14
  )

  const budgetPeriodEnd = addDays(budgetPeriodStart, 13)

  // Only actual expenses from Everyday Spendings count
  const getFortnightlySpending = (
    startDate: string,
    endDate: string
  ) =>
    transactions
      .filter(
        (transaction) =>
          transaction.type === 'Expense' &&
          transaction.account === 'Everyday Spendings' &&
          transaction.date >= startDate &&
          transaction.date <= endDate
      )
      .reduce((total, transaction) => total + transaction.amount, 0)

  // Calculate rollover from all completed budget periods
  let budgetRollover = 0

  for (
    let period = 0;
    period < currentBudgetPeriodIndex;
    period += 1
  ) {
    const previousStart = addDays(BUDGET_START_DATE, period * 14)
    const previousEnd = addDays(previousStart, 13)

    const previousSpending = getFortnightlySpending(
      previousStart,
      previousEnd
    )

    budgetRollover += FORTNIGHTLY_ALLOWANCE - previousSpending
  }

  // Current allowance includes any previous rollover
  const budgetAllowance = FORTNIGHTLY_ALLOWANCE + budgetRollover

  const budgetSpent = getFortnightlySpending(
  budgetPeriodStart,
  budgetPeriodEnd
)

  const budgetRemaining = budgetAllowance - budgetSpent

  const budgetProgress =
    budgetAllowance > 0
      ? Math.min((budgetSpent / budgetAllowance) * 100, 100)
      : 100

  // Current fortnight's spending by category
  const fortnightCategoryTotals = transactions
    .filter(
      (transaction) =>
        transaction.type === 'Expense' &&
        transaction.account === 'Everyday Spendings' &&
        transaction.date >= budgetPeriodStart &&
        transaction.date <= budgetPeriodEnd
    )
    .reduce<Record<string, number>>((totals, transaction) => {
      totals[transaction.category] =
        (totals[transaction.category] || 0) + transaction.amount

      return totals
    }, {})
  const totalAccountBalance = accountGroups
    .flatMap((group) => group.accounts)
    .reduce(
      (total, account) =>
        total + (Number(balances[account.name]) || 0),
      0
    )

  const totalAssetValue = otherAssets.reduce(
    (total, asset) => total + (Number(balances[asset.name]) || 0),
    0
  )

  const totalHouseholdValue = totalAccountBalance + totalAssetValue

    // INVESTMENT PORTFOLIO CALCULATIONS

  const totalInvestmentValue = investments.reduce(
    (total, investment) => total + investment.currentValue,
    0
  )

  const totalInvestmentCost = investments.reduce(
    (total, investment) => total + investment.purchaseCost,
    0
  )

  const investmentGainLoss = totalInvestmentValue - totalInvestmentCost

  const personalInvestmentValue = investments
    .filter((investment) => investment.ownership === 'Personal')
    .reduce((total, investment) => total + investment.currentValue, 0)

  const smsfInvestmentValue = investments
    .filter((investment) => investment.ownership === 'SMSF')
    .reduce((total, investment) => total + investment.currentValue, 0)

  // DEBT SUMMARY CALCULATIONS

  const totalDebt = debts.reduce(
    (total, debt) => total + debt.balance,
    0
  )

  // Convert repayments into an estimated monthly amount
  const monthlyDebtRepayments = debts.reduce((total, debt) => {
    let monthlyAmount = debt.repaymentAmount

    if (debt.repaymentFrequency === 'Weekly') {
      monthlyAmount = debt.repaymentAmount * 52 / 12
    } else if (debt.repaymentFrequency === 'Fortnightly') {
      monthlyAmount = debt.repaymentAmount * 26 / 12
    }

    return total + monthlyAmount
  }, 0)


  // FUTURE PLANNER CALCULATIONS

  const planMonths = Math.max(
    0,
    Math.round(futurePlan.years * 12)
  )

  // Convert contributions into an average monthly amount
  const monthlyContribution =
    futurePlan.contributionFrequency === 'Weekly'
      ? futurePlan.contributionAmount * 52 / 12
      : futurePlan.contributionFrequency === 'Fortnightly'
        ? futurePlan.contributionAmount * 26 / 12
        : futurePlan.contributionAmount

  // Calculate the assumed monthly growth rate
  const annualRate = Math.max(0, futurePlan.annualReturn) / 100

  const monthlyRate =
    Math.pow(1 + annualRate, 1 / 12) - 1

  const growthFactor = Math.pow(1 + monthlyRate, planMonths)

  // Project starting savings forward
  const projectedStartingBalance =
    futurePlan.startingBalance * growthFactor

  // Project future regular contributions
  const projectedContributions =
    monthlyRate === 0
      ? monthlyContribution * planMonths
      : monthlyContribution *
        ((growthFactor - 1) / monthlyRate)

  const totalPlannedContributions =
    monthlyContribution * planMonths

  const projectedFutureValue =
    projectedStartingBalance + projectedContributions

  const estimatedGrowth =
    projectedFutureValue -
    futurePlan.startingBalance -
    totalPlannedContributions

  // SHOW LOADING SCREEN WHILE CHECKING LOGIN
  if (authLoading) {
    return (
      <div className="auth-screen">
        <div className="form-panel auth-card">
          <h2>Baker's Budget Reality</h2>
          <p>Checking your login...</p>
        </div>
      </div>
    )
  }

  // SHOW LOGIN OR REGISTRATION SCREEN
  if (!session) {
    return (
      <div className="auth-screen">
        <section className="form-panel auth-card">
          <div className="auth-brand">
            <div className="brand-icon">B</div>
            <div>
              <h2>Baker's Budget</h2>
              <span>REALITY</span>
            </div>
          </div>

          <div className="form-panel-heading">
            <span className="eyebrow">YOUR HOUSEHOLD FINANCES</span>
            <h3>
              {authMode === 'login'
                ? 'Welcome back'
                : 'Create your account'}
            </h3>
            <p>
              {authMode === 'login'
                ? 'Sign in to access your household finances.'
                : 'Create your secure household login.'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit}>
            <div className="form-field">
              <label htmlFor="auth-email">Email address</label>
              <input
                id="auth-email"
                type="email"
                value={authEmail}
                onChange={(event) => setAuthEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                value={authPassword}
                onChange={(event) => setAuthPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete={
                  authMode === 'signup' ? 'new-password' : 'current-password'
                }
                minLength={authMode === 'signup' ? 8 : undefined}
                required
              />
              {authMode === 'signup' && (
                <small>Use at least 8 characters.</small>
              )}
            </div>

            <div className="form-actions">
              <button
                className="primary-action"
                type="submit"
                disabled={authSubmitting}
              >
                {authSubmitting
                  ? 'Please wait...'
                  : authMode === 'login'
                    ? 'Sign in'
                    : 'Create account'}
              </button>
            </div>
          </form>

          {authMessage && (
            <div className="auth-feedback auth-success" role="status">
              {authMessage}
            </div>
          )}

          {authError && (
            <div className="auth-feedback auth-error" role="alert">
              {authError}
            </div>
          )}

          <div className="auth-switch">
            {authMode === 'login'
              ? "Don't have an account?"
              : 'Already have an account?'}
            <button
              className="text-button"
              type="button"
              onClick={() => {
                setAuthMode((current) =>
                  current === 'login' ? 'signup' : 'login'
                )
                setAuthMessage('')
                setAuthError('')
              }}
            >
              {authMode === 'login' ? 'Create account' : 'Sign in'}
            </button>
          </div>

          <p className="auth-note">
            Your existing financial information remains saved in this
            browser. Cloud synchronisation has not been activated yet.
          </p>
        </section>
      </div>
    )
  }

  // HOUSEHOLD SETUP SCREEN
  if (!householdReady) {
    return (
      <div className="auth-screen">
        <section className="form-panel auth-card">
          <div className="auth-brand">
            <div className="brand-icon">B</div>
            <div>
              <h2>Baker's Budget</h2>
              <span>REALITY</span>
            </div>
          </div>

          <div className="form-panel-heading">
            <span className="eyebrow">HOUSEHOLD SETUP</span>
            <h3>Set up your household</h3>
            <p>
              Create your shared household space and transfer
              your existing financial information to Supabase.
            </p>
          </div>

          <div className="form-field">
            <label>Household name</label>
            <input
              type="text"
              value={HOUSEHOLD_NAME}
              readOnly
            />
          </div>

          <div className="auth-note">
            Your existing accounts, transactions, budgets,
            goals, debts and investments will be transferred
            into your new household.
          </div>

          {householdError && (
            <div className="auth-feedback auth-error" role="alert">
              {householdError}
            </div>
          )}

          <div className="form-actions">
            <button
              className="primary-action"
              type="button"
              onClick={handleCreateHousehold}
              disabled={householdSubmitting}
            >
              {householdSubmitting
                ? 'Creating household...'
                : 'Create household and transfer data'}
            </button>
          </div>

          <p className="auth-note">
            Automatic cloud synchronisation between household
            members will be configured in the next stage.
          </p>
        </section>
      </div>
    )
  }
 

  // CHECKING HOUSEHOLD STATUS
  if (session && householdLoading) {
    return (
      <div className="auth-screen">
        <div className="form-panel auth-card">
          <h2>Baker's Budget Reality</h2>
          <p>Checking your household information...</p>
        </div>
      </div>
    )
  }

  // HOUSEHOLD SETUP SCREEN
  if (session && (!householdReady || !householdId)) {
    return (
      <div className="auth-screen">
        <section className="form-panel auth-card">
          <div className="auth-brand">
            <div className="brand-icon">B</div>
            <div>
              <h2>Baker's Budget</h2>
              <span>REALITY</span>
            </div>
          </div>

          <div className="form-panel-heading">
            <span className="eyebrow">HOUSEHOLD SETUP</span>
            <h3>Set up your household</h3>
            <p>
              Create your shared household space. Your existing
              financial information will be transferred to Supabase.
            </p>
          </div>

          <div className="form-field">
            <label>Household name</label>
            <input
              value={HOUSEHOLD_NAME}
              readOnly
            />
          </div>

          {householdError && (
            <div className="auth-feedback auth-error" role="alert">
              {householdError}
            </div>
          )}

          {!householdError && (
            <div className="form-actions">
              <button
                className="primary-action"
                type="button"
                onClick={handleCreateHousehold}
                disabled={householdSubmitting}
              >
                {householdSubmitting
                  ? 'Creating household...'
                  : 'Create household and transfer my data'}
              </button>
            </div>
          )}

          {householdError && (
            <p className="auth-note">
              Please refresh the page and try again. Your local
              financial information has not been deleted.
            </p>
          )}

          <button
            className="text-button"
            type="button"
            onClick={handleSignOut}
          >
            Sign out
          </button>
        </section>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">B</div>
          <div>
            <h2>Baker's Budget</h2>
            <span>REALITY</span>
          </div>
        </div>

        <div className="household-label">HOUSEHOLD FINANCES</div>

        <nav>
          {navigation.map((item) => (
            <button
              key={item.label}
              className={`nav-item ${active === item.label ? 'selected' : ''}`}
              onClick={() => setActive(item.label)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="couple-card">
            <div className="avatar-pair">
              <span>M</span>
              <span>J</span>
            </div>
            <div>
              <strong>Matt & Jazy</strong>
              <small>2 members</small>
            </div>
            <span className="online-dot" />
          </div>
          <div className="sidebar-footer">YOUR MONEY. YOUR FUTURE.</div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="eyebrow">HOUSEHOLD FINANCIAL CENTRE</div>
            <h1>{active === 'Dashboard' ? 'Your financial picture' : active}</h1>
            <p>One household. One plan. A better financial future.</p>
          </div>
          <div className="topbar-right">
            <div className="date-label">AUSTRALIAN DOLLARS · AUD</div>
            <div className="profile-pair">
              <span>M</span>
              <span>J</span>
              <small>Our account</small>
            </div>
          </div>
        </header>

<button
  className="text-button"
  type="button"
  onClick={handleSignOut}
>
  Sign out
</button>
        {householdRole === 'owner' && (
        <section className="form-panel">
          <h2>Household Members</h2>
          <p>Invite Jazy to access your shared household finances.</p>

          <div className="form-group">
            <label htmlFor="inviteEmail">Email address</label>
            <input
              id="inviteEmail"
              type="email"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
              placeholder="Enter email address"
            />
          </div>

          <button
            type="button"
            onClick={handleCreateInvitation}
            disabled={inviteLoading || !inviteEmail.trim()}
          >
            {inviteLoading ? 'Creating invitation...' : 'Create invitation'}
          </button>

          {inviteLink && (
            <div className="success-message">
              <p>Invitation created successfully.</p>
              <input
                type="text"
                value={inviteLink}
                readOnly
              />
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(inviteLink)
                }}
              >
                Copy invitation link
              </button>
            </div>
          )}
        </section>
                )}

{/* BACKUP & RESTORE PAGE */}
{active === 'Backup & Restore' && (
  <section className="accounts-page">
    <div className="accounts-intro">
      <div>
        <span className="eyebrow">PROTECT YOUR HOUSEHOLD FINANCES</span>
        <h2>Backup & Restore</h2>
        <p>
          Keep a safe copy of your household financial information
          and restore it whenever needed.
        </p>
      </div>

      <div className="accounts-total">
        <span>BACKUP COVERAGE</span>
        <strong>6 sections</strong>
        <small>Your saved household information</small>
      </div>
    </div>

    {/* DOWNLOAD BACKUP */}
    <div className="form-panel">
      <div className="form-panel-heading">
        <span className="eyebrow">PROTECT YOUR DATA</span>
        <h3>Download a backup</h3>
        <p>
          Create a copy of all your current household information
          as a downloadable JSON file.
        </p>
      </div>

      <div className="expense-list">
        {[
          'Bank account balances and other assets',
          'Income, expenses and transfers',
          'Savings goals and cash savings',
          'Loans and debt information',
          'Future Planner settings',
          'Personal and SMSF investments',
        ].map((item) => (
          <div className="expense-row" key={item}>
            <div className="expense-name">
              <strong>{item}</strong>
            </div>
            <span>✓</span>
          </div>
        ))}
      </div>

      <div className="form-actions">
        <button
          className="primary-action"
          type="button"
          onClick={downloadBackup}
        >
          ↓ Download household backup
        </button>
      </div>
    </div>

    {/* RESTORE BACKUP */}
    <div className="form-panel">
      <div className="form-panel-heading">
        <span className="eyebrow">RESTORE YOUR INFORMATION</span>
        <h3>Restore from backup</h3>
        <p>
          Select a previously downloaded Baker's Budget Reality
          backup file.
        </p>
      </div>

      <div className="form-field">
        <label htmlFor="backup-file">
          Select backup file (.json)
        </label>

        <input
          id="backup-file"
          type="file"
          accept=".json,application/json"
          onChange={(event) =>
            setBackupFile(event.target.files?.[0] ?? null)
          }
        />
      </div>

      {backupFile && (
        <p>Selected file: {backupFile.name}</p>
      )}

      <div className="form-actions">
        <button
          className="primary-action"
          type="button"
          disabled={!backupFile}
          onClick={restoreBackup}
        >
          ↑ Restore household backup
        </button>
      </div>
    </div>

    {backupMessage && (
      <div className="empty-state" role="status">
        {backupMessage}
      </div>
    )}

    <div className="form-panel">
      <div className="form-panel-heading">
        <span className="eyebrow">IMPORTANT INFORMATION</span>
        <h3>Keep your backups safe</h3>
      </div>

      <p>
        Your app currently saves information locally in your browser.
        Download backups regularly and keep copies somewhere safe,
        such as an external drive or secure cloud storage.
      </p>

      <p>
        Backup files contain personal financial information and
        are not password protected. Store them securely.
      </p>

      <p>
        Restoring a backup replaces the existing information in
        this browser. Download a fresh backup before restoring
        an older one.
      </p>
    </div>
  </section>
)}


        {/* ACCOUNTS PAGE */}
        {active === 'Accounts' && (
          <section className="accounts-page">
            <div className="accounts-intro">
              <div>
                <span className="eyebrow">YOUR HOUSEHOLD MONEY</span>
                <h2>Our Accounts</h2>
                <p>All your household accounts and savings in one place.</p>
              </div>
              <div className="accounts-total">
                <span>TOTAL HOUSEHOLD VALUE</span>
                <strong>{money(totalHouseholdValue)}</strong>
                <small>
                  Bank accounts: {money(totalAccountBalance)} · Other assets:{' '}
                  {money(totalAssetValue)}
                </small>
              </div>
            </div>

            {accountGroups.map((group) => (
              <div className="account-group" key={group.name}>
                <div className="account-group-heading">
                  <div>
                    <h3>{group.name}</h3>
                    <p>{group.subtitle}</p>
                  </div>
                  <span>{group.accounts.length} accounts</span>
                </div>

                <div className="account-card-grid">
                  {group.accounts.map((account) => (
                    <article className="account-card" key={account.name}>
                      <div className="account-card-icon">{account.icon}</div>
                      <div className="account-card-info">
                        <strong>{account.name}</strong>
                        <small>{account.purpose}</small>
                      </div>
                      <div className="account-card-balance">
                        <input
                          type="number"
                          step="0.01"
                          placeholder="Enter balance"
                          value={balances[account.name] ?? ''}
                          onChange={(event) =>
                            updateBalance(account.name, event.target.value)
                          }
                        />
                        <small>Balance (AUD)</small>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}

            <div className="account-group">
              <div className="account-group-heading">
                <div>
                  <h3>Other Assets</h3>
                  <p>Your savings outside everyday banking</p>
                </div>
              </div>

              <div className="account-card-grid">
                {otherAssets.map((asset) => (
                  <article
                    className="account-card asset-card"
                    key={asset.name}
                  >
                    <div className="account-card-icon">{asset.icon}</div>
                    <div className="account-card-info">
                      <strong>{asset.name}</strong>
                      <small>{asset.purpose}</small>
                    </div>
                    <div className="account-card-balance">
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Enter value"
                        value={balances[asset.name] ?? ''}
                        onChange={(event) =>
                          updateBalance(asset.name, event.target.value)
                        }
                      />
                      <small>Value (AUD)</small>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}


{/* INVESTMENTS PAGE */}
{active === 'Investments' && (
  <section className="accounts-page">
    <div className="accounts-intro">
      <div>
        <span className="eyebrow">GROW AND TRACK YOUR WEALTH</span>
        <h2>Investment Portfolio</h2>
        <p>
          Keep your personal and SMSF investments together
          in one portfolio overview.
        </p>
      </div>

      <div className="accounts-total">
        <span>TOTAL PORTFOLIO VALUE</span>
        <strong>{money(totalInvestmentValue)}</strong>
        <small>{investments.length} recorded holdings</small>
      </div>
    </div>

    {/* PORTFOLIO SUMMARY */}
    <section className="metric-grid">
      <article className="metric-card primary-metric">
        <div className="metric-top">
          <span>CURRENT VALUE</span>
          <span className="metric-icon green">↗</span>
        </div>
        <strong>{money(totalInvestmentValue)}</strong>
        <small>Combined investment value</small>
      </article>

      <article className="metric-card">
        <div className="metric-top">
          <span>PURCHASE COST</span>
          <span className="metric-icon blue">$</span>
        </div>
        <strong>{money(totalInvestmentCost)}</strong>
        <small>Original recorded cost</small>
      </article>

      <article className="metric-card highlight-metric">
        <div className="metric-top">
          <span>GAIN / LOSS</span>
          <span className="metric-icon purple">◇</span>
        </div>
        <strong>
          {investmentGainLoss < 0 ? '−' : '+'}
          {money(Math.abs(investmentGainLoss))}
        </strong>
        <small>Unrealised difference</small>
      </article>
    </section>

    {/* OWNERSHIP BREAKDOWN */}
    <div className="form-panel">
      <div className="form-panel-heading">
        <span className="eyebrow">INVESTMENT OWNERSHIP</span>
        <h3>Personal and SMSF holdings</h3>
        <p>See how your investments are divided by ownership.</p>
      </div>

      <div className="expense-list">
        <div className="expense-row">
          <div className="expense-name">
            <strong>Personal investments</strong>
          </div>
          <strong>{money(personalInvestmentValue)}</strong>
        </div>

        <div className="expense-row">
          <div className="expense-name">
            <strong>SMSF investments</strong>
          </div>
          <strong>{money(smsfInvestmentValue)}</strong>
        </div>
      </div>
    </div>

    {/* ADD INVESTMENT FORM */}
    <div className="form-panel">
      <div className="form-panel-heading">
        <span className="eyebrow">RECORD AN INVESTMENT</span>
        <h3>Add an investment</h3>
        <p>Enter the details of a new investment holding.</p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          addInvestment()
        }}
      >
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="investment-name">Investment name</label>
            <input
              id="investment-name"
              value={investmentName}
              onChange={(event) => setInvestmentName(event.target.value)}
              placeholder="e.g. Gold bullion"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="investment-type">Investment type</label>
            <select
              id="investment-type"
              value={investmentAssetType}
              onChange={(event) =>
                setInvestmentAssetType(
                  event.target.value as Investment['assetType']
                )
              }
            >
              <option value="Gold Bullion">Gold Bullion</option>
              <option value="Silver Bullion">Silver Bullion</option>
              <option value="Platinum Bullion">Platinum Bullion</option>
              <option value="Shares">Shares</option>
              <option value="ETFs">ETFs</option>
              <option value="Cryptocurrency">Cryptocurrency</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="investment-ownership">Ownership</label>
            <select
              id="investment-ownership"
              value={investmentOwnership}
              onChange={(event) =>
                setInvestmentOwnership(
                  event.target.value as Investment['ownership']
                )
              }
            >
              <option value="Personal">Personal</option>
              <option value="SMSF">SMSF</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="investment-quantity">
              Quantity (units, shares or troy oz)
            </label>
            <input
              id="investment-quantity"
              type="number"
              min="0.0001"
              step="any"
              value={investmentQuantity}
              onChange={(event) =>
                setInvestmentQuantity(event.target.value)
              }
              placeholder="e.g. 10"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="investment-purchase-cost">
              Total purchase cost (AUD)
            </label>
            <input
              id="investment-purchase-cost"
              type="number"
              min="0"
              step="0.01"
              value={investmentPurchaseCost}
              onChange={(event) =>
                setInvestmentPurchaseCost(event.target.value)
              }
              placeholder="5000"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="investment-current-value">
              Current total value (AUD)
            </label>
            <input
              id="investment-current-value"
              type="number"
              min="0"
              step="0.01"
              value={investmentCurrentValue}
              onChange={(event) =>
                setInvestmentCurrentValue(event.target.value)
              }
              placeholder="5500"
              required
            />
          </div>
        </div>

        <div className="form-actions">
          <button className="primary-action" type="submit">
            + Add investment
          </button>
        </div>
      </form>
    </div>

    {/* INVESTMENT HOLDINGS */}
    <div className="form-panel">
      <div className="form-panel-heading">
        <span className="eyebrow">YOUR INVESTMENT REGISTER</span>
        <h3>Our holdings</h3>
        <p>Review holdings and update their valuations when required.</p>
      </div>

      {investments.length === 0 ? (
        <div className="empty-state">
          No investments recorded yet. Add your first holding above.
        </div>
      ) : (
        <div className="expense-list">
          {investments.map((investment) => {
            const gainLoss =
              investment.currentValue - investment.purchaseCost

            return (
              <article className="panel spending-panel" key={investment.id}>
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">
                      {investment.ownership} · {investment.assetType}
                    </span>
                    <h3>{investment.name}</h3>
                  </div>

                  <button
                    className="delete-action"
                    type="button"
                    onClick={() => deleteInvestment(investment.id)}
                  >
                    Delete
                  </button>
                </div>

                <div className="spending-total">
                  {money(investment.currentValue)}
                </div>

                <div className="expense-list">
                  <div className="expense-row">
                    <div className="expense-name">
                      <strong>Quantity</strong>
                    </div>
                    <strong>{investment.quantity}</strong>
                  </div>

                  <div className="expense-row">
                    <div className="expense-name">
                      <strong>Purchase cost</strong>
                    </div>
                    <strong>{money(investment.purchaseCost)}</strong>
                  </div>

                  <div className="expense-row">
                    <div className="expense-name">
                      <strong>Gain / loss</strong>
                    </div>
                    <strong>
                      {gainLoss < 0 ? '−' : '+'}
                      {money(Math.abs(gainLoss))}
                    </strong>
                  </div>
                </div>

                <div className="form-field" style={{ maxWidth: '300px' }}>
                  <label htmlFor={`investment-value-${investment.id}`}>
                    Update current value (AUD)
                  </label>
                  <input
                    id={`investment-value-${investment.id}`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={investment.currentValue}
                    onChange={(event) =>
                      updateInvestmentValue(
                        investment.id,
                        event.target.value
                      )
                    }
                  />
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  </section>
)}

{/* FUTURE PLANNER PAGE */}
{active === 'Future Planner' && (
  <section className="accounts-page">
    <div className="accounts-intro">
      <div>
        <span className="eyebrow">PLAN BEYOND TODAY</span>
        <h2>Our Future Planner</h2>
        <p>
          Explore what your savings could look like over the years
          by changing your contributions and assumptions.
        </p>
      </div>

      <div className="accounts-total">
        <span>PROJECTED FUTURE BALANCE</span>
        <strong>{money(projectedFutureValue)}</strong>
        <small>After {futurePlan.years} years</small>
      </div>
    </div>

    {/* PROJECTION SUMMARY */}
    <section className="metric-grid">
      <article className="metric-card primary-metric">
        <div className="metric-top">
          <span>STARTING SAVINGS</span>
          <span className="metric-icon green">◎</span>
        </div>
        <strong>{money(futurePlan.startingBalance)}</strong>
        <small>Your starting balance</small>
      </article>

      <article className="metric-card">
        <div className="metric-top">
          <span>FUTURE CONTRIBUTIONS</span>
          <span className="metric-icon blue">↗</span>
        </div>
        <strong>{money(totalPlannedContributions)}</strong>
        <small>Additional savings planned</small>
      </article>

      <article className="metric-card highlight-metric">
        <div className="metric-top">
          <span>ESTIMATED GROWTH</span>
          <span className="metric-icon purple">✦</span>
        </div>
        <strong>{money(estimatedGrowth)}</strong>
        <small>Based on your assumed growth rate</small>
      </article>
    </section>

    {/* WHAT-IF SETTINGS */}
    <div className="form-panel">
      <div className="form-panel-heading">
        <span className="eyebrow">CHANGE YOUR FUTURE</span>
        <h3>What-if savings calculator</h3>
        <p>
          Change these figures to explore different savings scenarios.
          Your settings are saved automatically.
        </p>
      </div>

      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="future-starting-balance">
            Starting savings (AUD)
          </label>
          <input
            id="future-starting-balance"
            type="number"
            min="0"
            step="0.01"
            value={futurePlan.startingBalance}
            onChange={(event) =>
              setFuturePlan((current) => ({
                ...current,
                startingBalance: Math.max(0, Number(event.target.value) || 0),
              }))
            }
          />
        </div>

        <div className="form-field">
          <label htmlFor="future-contribution">
            Regular contribution (AUD)
          </label>
          <input
            id="future-contribution"
            type="number"
            min="0"
            step="0.01"
            value={futurePlan.contributionAmount}
            onChange={(event) =>
              setFuturePlan((current) => ({
                ...current,
                contributionAmount: Math.max(0, Number(event.target.value) || 0),
              }))
            }
          />
        </div>

        <div className="form-field">
          <label htmlFor="future-frequency">
            Contribution frequency
          </label>
          <select
            id="future-frequency"
            value={futurePlan.contributionFrequency}
            onChange={(event) =>
              setFuturePlan((current) => ({
                ...current,
                contributionFrequency:
                  event.target.value as FuturePlan['contributionFrequency'],
              }))
            }
          >
            <option value="Weekly">Weekly</option>
            <option value="Fortnightly">Fortnightly</option>
            <option value="Monthly">Monthly</option>
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="future-years">
            Projection period (years)
          </label>
          <input
            id="future-years"
            type="number"
            min="1"
            max="50"
            step="1"
            value={futurePlan.years}
            onChange={(event) =>
              setFuturePlan((current) => ({
                ...current,
                years: Math.min(
                  50,
                  Math.max(1, Number(event.target.value) || 1)
                ),
              }))
            }
          />
        </div>

        <div className="form-field">
          <label htmlFor="future-return">
            Assumed annual growth (%)
          </label>
          <input
            id="future-return"
            type="number"
            min="0"
            max="30"
            step="0.1"
            value={futurePlan.annualReturn}
            onChange={(event) =>
              setFuturePlan((current) => ({
                ...current,
                annualReturn: Math.min(
                  30,
                  Math.max(0, Number(event.target.value) || 0)
                ),
              }))
            }
          />
        </div>
      </div>
    </div>

    {/* PROJECTED RESULT */}
    <div className="form-panel">
      <div className="form-panel-heading">
        <span className="eyebrow">WHERE COULD WE BE?</span>
        <h3>Your projected future</h3>
        <p>
          Estimated results based on the settings above.
        </p>
      </div>

      <div className="accounts-total">
        <span>PROJECTED BALANCE IN {futurePlan.years} YEARS</span>
        <strong>{money(projectedFutureValue)}</strong>
        <small>
          Starting savings plus contributions and estimated growth
        </small>
      </div>

      <div className="expense-list">
        <div className="expense-row">
          <div className="expense-name">
            <strong>Starting savings</strong>
          </div>
          <strong>{money(futurePlan.startingBalance)}</strong>
        </div>

        <div className="expense-row">
          <div className="expense-name">
            <strong>Planned contributions</strong>
          </div>
          <strong>{money(totalPlannedContributions)}</strong>
        </div>

        <div className="expense-row">
          <div className="expense-name">
            <strong>Estimated growth</strong>
          </div>
          <strong>{money(estimatedGrowth)}</strong>
        </div>
      </div>

      <p>
        This is an illustrative projection, not a guaranteed outcome.
        It excludes fees, tax and inflation. Actual returns may be
        lower or higher.
      </p>
    </div>
  </section>
)}

{/* DEBT MANAGER PAGE */}
{active === 'Debt Manager' && (
  <section className="accounts-page">
    <div className="accounts-intro">
      <div>
        <span className="eyebrow">TAKE CONTROL OF YOUR DEBT</span>
        <h2>Debt Manager</h2>
        <p>Track what you owe, repayments and your progress towards becoming debt-free.</p>
      </div>

      <div className="accounts-total">
        <span>TOTAL OUTSTANDING DEBT</span>
        <strong>{money(totalDebt)}</strong>
        <small>{debts.length} recorded debts</small>
      </div>
    </div>

    <section className="metric-grid">
      <article className="metric-card primary-metric">
        <div className="metric-top">
          <span>TOTAL DEBT</span>
          <span className="metric-icon orange">↘</span>
        </div>
        <strong>{money(totalDebt)}</strong>
        <small>Current outstanding balances</small>
      </article>

      <article className="metric-card">
        <div className="metric-top">
          <span>MONTHLY REPAYMENTS</span>
          <span className="metric-icon blue">↗</span>
        </div>
        <strong>{money(monthlyDebtRepayments)}</strong>
        <small>Estimated monthly equivalent</small>
      </article>

      <article className="metric-card highlight-metric">
        <div className="metric-top">
          <span>NUMBER OF DEBTS</span>
          <span className="metric-icon purple">◇</span>
        </div>
        <strong>{debts.length}</strong>
        <small>Recorded loans and debts</small>
      </article>
    </section>

    {/* ADD DEBT FORM */}
    <div className="form-panel">
      <div className="form-panel-heading">
        <span className="eyebrow">RECORD A LIABILITY</span>
        <h3>Add a debt</h3>
        <p>Enter the details of a loan, credit card or other liability.</p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          addDebt()
        }}
      >
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="debt-name">Debt name</label>
            <input
              id="debt-name"
              value={debtName}
              onChange={(event) => setDebtName(event.target.value)}
              placeholder="e.g. Personal loan"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="debt-lender">Lender</label>
            <input
              id="debt-lender"
              value={debtLender}
              onChange={(event) => setDebtLender(event.target.value)}
              placeholder="e.g. Bank or finance company"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="debt-balance">Outstanding balance (AUD)</label>
            <input
              id="debt-balance"
              type="number"
              min="0.01"
              step="0.01"
              value={debtBalance}
              onChange={(event) => setDebtBalance(event.target.value)}
              placeholder="25000"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="debt-interest">Interest rate (%)</label>
            <input
              id="debt-interest"
              type="number"
              min="0"
              step="0.01"
              value={debtInterestRate}
              onChange={(event) => setDebtInterestRate(event.target.value)}
              placeholder="Leave blank if unknown"
            />
          </div>

          <div className="form-field">
            <label htmlFor="debt-repayment">Regular repayment (AUD)</label>
            <input
              id="debt-repayment"
              type="number"
              min="0"
              step="0.01"
              value={debtRepaymentAmount}
              onChange={(event) => setDebtRepaymentAmount(event.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="debt-frequency">Repayment frequency</label>
            <select
              id="debt-frequency"
              value={debtRepaymentFrequency}
              onChange={(event) =>
                setDebtRepaymentFrequency(
                  event.target.value as Debt['repaymentFrequency']
                )
              }
            >
              <option value="Weekly">Weekly</option>
              <option value="Fortnightly">Fortnightly</option>
              <option value="Monthly">Monthly</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="debt-next-payment">Next repayment date</label>
            <input
              id="debt-next-payment"
              type="date"
              value={debtNextPaymentDate}
              onChange={(event) => setDebtNextPaymentDate(event.target.value)}
            />
          </div>
        </div>

        <div className="form-actions">
          <button className="primary-action" type="submit">
            + Add debt
          </button>
        </div>
      </form>
    </div>

    {/* DEBT LIST */}
    <div className="form-panel">
      <div className="form-panel-heading">
        <span className="eyebrow">YOUR LIABILITIES</span>
        <h3>Recorded debts</h3>
        <p>Keep outstanding balances up to date as you make repayments.</p>
      </div>

      {debts.length === 0 ? (
        <div className="empty-state">
          No debts recorded yet. Add your first debt above.
        </div>
      ) : (
        <div className="expense-list">
          {debts.map((debt) => (
            <article className="panel spending-panel" key={debt.id}>
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">{debt.lender}</span>
                  <h3>{debt.name}</h3>
                </div>

                <button
                  className="delete-action"
                  type="button"
                  onClick={() => deleteDebt(debt.id)}
                >
                  Delete
                </button>
              </div>

              <div className="spending-total">
                {money(debt.balance)}
              </div>

              <div className="expense-list">
                <div className="expense-row">
                  <div className="expense-name">
                    <strong>Interest rate</strong>
                  </div>
                  <strong>
                    {debt.interestRate === null
                      ? 'Not entered'
                      : `${debt.interestRate}%`}
                  </strong>
                </div>

                <div className="expense-row">
                  <div className="expense-name">
                    <strong>Regular repayment</strong>
                  </div>
                  <strong>
                    {money(debt.repaymentAmount)} / {debt.repaymentFrequency}
                  </strong>
                </div>

                <div className="expense-row">
                  <div className="expense-name">
                    <strong>Next repayment</strong>
                  </div>
                  <strong>
                    {debt.nextPaymentDate
                      ? formatDate(debt.nextPaymentDate)
                      : 'Not set'}
                  </strong>
                </div>
              </div>

              <div className="form-field" style={{ maxWidth: '300px' }}>
                <label htmlFor={`debt-balance-${debt.id}`}>
                  Update outstanding balance (AUD)
                </label>
                <input
                  id={`debt-balance-${debt.id}`}
                  type="number"
                  min="0"
                  step="0.01"
                  value={debt.balance}
                  onChange={(event) =>
                    updateDebtBalance(debt.id, event.target.value)
                  }
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  </section>
)}

{/* GOALS & SAVINGS PAGE */}
{active === 'Goals & Savings' && (
  <section className="accounts-page">
    <div className="accounts-intro">
      <div>
        <span className="eyebrow">BUILD YOUR FINANCIAL FUTURE</span>
        <h2>Goals & Savings</h2>
        <p>Set targets, track your progress and celebrate milestones.</p>
      </div>

      <div className="accounts-total">
        <span>TOTAL SAVED TOWARDS GOALS</span>
        <strong>
          {money(goals.reduce((total, goal) => total + goal.saved, 0))}
        </strong>
        <small>
          Across {goals.length} savings {goals.length === 1 ? 'goal' : 'goals'}
        </small>
      </div>
    </div>

    {/* CASH SAVINGS SECTION */}
<div className="form-panel">
  <div className="form-panel-heading">
    <span className="eyebrow">YOUR CASH RESERVES</span>
    <h3>Cash Savings</h3>
    <p>
      Track physical cash you've put aside outside your bank accounts.
    </p>
  </div>

  <div className="accounts-total">
    <span>TOTAL CASH SAVINGS</span>
    <strong>{money(Number(balances['Cash Savings']) || 0)}</strong>
    <small>Physical cash reserves (AUD)</small>
  </div>

  <div className="form-field" style={{ maxWidth: '320px' }}>
    <label htmlFor="cash-savings-balance">
      Update cash savings balance
    </label>
    <input
      id="cash-savings-balance"
      type="number"
      min="0"
      step="0.01"
      placeholder="0.00"
      value={balances['Cash Savings'] ?? ''}
      onChange={(event) =>
        updateBalance('Cash Savings', event.target.value)
      }
    />
  </div>
</div>

    <div className="form-panel">
      <div className="form-panel-heading">
        <span className="eyebrow">YOUR NEXT MILESTONE</span>
        <h3>Create a savings goal</h3>
        <p>Give your savings a target to work towards.</p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          addGoal()
        }}
      >
        <div className="form-grid">
          <div className="form-field full-width">
            <label htmlFor="goal-name">Goal name</label>
            <input
              id="goal-name"
              value={goalName}
              onChange={(event) => setGoalName(event.target.value)}
              placeholder="e.g. Victoria relocation"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="goal-target">Target amount (AUD)</label>
            <input
              id="goal-target"
              type="number"
              min="0.01"
              step="0.01"
              value={goalTarget}
              onChange={(event) => setGoalTarget(event.target.value)}
              placeholder="10000"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="goal-saved">Already saved (AUD)</label>
            <input
              id="goal-saved"
              type="number"
              min="0"
              step="0.01"
              value={goalSaved}
              onChange={(event) => setGoalSaved(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="goal-date">Target date (optional)</label>
            <input
              id="goal-date"
              type="date"
              value={goalDate}
              onChange={(event) => setGoalDate(event.target.value)}
            />
          </div>
        </div>

        <div className="form-actions">
          <button className="primary-action" type="submit">
            + Create savings goal
          </button>
        </div>
      </form>
    </div>

    <div className="form-panel">
      <div className="form-panel-heading">
        <span className="eyebrow">YOUR FINANCIAL MILESTONES</span>
        <h3>Our savings goals</h3>
        <p>Update your saved amount as you make progress.</p>
      </div>

      {goals.length === 0 ? (
        <div className="empty-state">
          No savings goals yet. Create your first goal above.
        </div>
      ) : (
        <div className="expense-list">
          {goals.map((goal) => {
            const progress =
              goal.target > 0
                ? Math.min((goal.saved / goal.target) * 100, 100)
                : 0

            return (
              <article className="panel spending-panel" key={goal.id}>
                <div className="transaction-row">
                  <div className="transaction-details">
                    <strong>{goal.name}</strong>
                    <p>
                      {goal.targetDate
                        ? `Target date: ${formatDate(goal.targetDate)}`
                        : 'No target date set'}
                    </p>
                  </div>

                  <div className="transaction-amount">
                    {Math.round(progress)}%
                  </div>

                  <button
                    className="delete-action"
                    type="button"
                    onClick={() => deleteGoal(goal.id)}
                  >
                    Delete
                  </button>
                </div>

                <div className="spending-total">
                  {money(goal.saved)} of {money(goal.target)}
                </div>

                <div className="progress-track">
                  <div
                    style={{
                      width: `${progress}%`,
                      backgroundColor: '#239b75',
                    }}
                  />
                </div>

                <div className="form-field" style={{ maxWidth: '260px' }}>
                  <label htmlFor={`goal-saved-${goal.id}`}>
                    Update amount saved (AUD)
                  </label>
                  <input
                    id={`goal-saved-${goal.id}`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={goal.saved}
                    onChange={(event) =>
                      updateGoalSaved(goal.id, event.target.value)
                    }
                  />
                </div>

                {goal.saved >= goal.target && (
                  <p>Congratulations! You've reached your savings goal.</p>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  </section>
)}


        {/* FORTNIGHTLY BUDGET PAGE */}
{active === 'Budgets' && (
  <section className="accounts-page">
    <div className="accounts-intro">
      <div>
        <span className="eyebrow">MATT & JAZY'S HOUSEHOLD BUDGET</span>
        <h2>Fortnightly Spending</h2>
        <p>
          Keep everyday spending under control and carry unused
          money or overspending into the next fortnight.
        </p>
      </div>

      <div className="accounts-total">
        <span>MONEY REMAINING</span>
        <strong>{money(budgetRemaining)}</strong>
        <small>
          {formatDate(budgetPeriodStart)} – {formatDate(budgetPeriodEnd)}
        </small>
      </div>
    </div>

    <section className="metric-grid">
      <article className="metric-card primary-metric">
        <div className="metric-top">
          <span>AVAILABLE BUDGET</span>
          <span className="metric-icon green">$</span>
        </div>
        <strong>{money(budgetAllowance)}</strong>
        <small>Includes previous rollover</small>
      </article>

      <article className="metric-card">
        <div className="metric-top">
          <span>AMOUNT SPENT</span>
          <span className="metric-icon orange">↘</span>
        </div>
        <strong>{money(budgetSpent)}</strong>
        <small>Everyday Spendings expenses</small>
      </article>

      <article className="metric-card highlight-metric">
        <div className="metric-top">
          <span>REMAINING</span>
          <span className="metric-icon purple">◎</span>
        </div>
        <strong>{money(budgetRemaining)}</strong>
        <small>
          {budgetRemaining < 0 ? 'Currently over budget' : 'Available to spend'}
        </small>
      </article>
    </section>

    <article className="panel spending-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">FORTNIGHTLY ACCOUNTABILITY</span>
          <h3>Our spending progress</h3>
        </div>
        <span className="period-pill">14 days</span>
      </div>

      <div className="spending-total">
        {money(budgetSpent)} of {money(budgetAllowance)}
      </div>

      <div className="progress-track">
        <div
          style={{
            width: `${Math.max(0, budgetProgress)}%`,
            backgroundColor: budgetRemaining < 0 ? '#c74747' : '#239b75',
          }}
        />
      </div>

      <p>
        {budgetRemaining < 0
          ? `You are ${money(Math.abs(budgetRemaining))} over budget. This will reduce your next fortnight's allowance.`
          : `You have ${money(budgetRemaining)} remaining in this fortnight.`}
      </p>
    </article>

    <article className="panel spending-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">WHERE THE MONEY GOES</span>
          <h3>Spending by category</h3>
        </div>
      </div>

      {Object.keys(fortnightCategoryTotals).length === 0 ? (
        <div className="empty-state">
          No everyday spending recorded in this budget period yet.
        </div>
      ) : (
        <div className="expense-list">
          {Object.entries(fortnightCategoryTotals)
            .sort((a, b) => b[1] - a[1])
            .map(([category, amount]) => (
              <div className="expense-row" key={category}>
                <div className="expense-name">
                  <span className="expense-icon">
                    {categoryStyles[category]?.icon ?? '📦'}
                  </span>
                  <div>
                    <strong>{category}</strong>
                    <small>Everyday Spendings</small>
                  </div>
                </div>
                <strong>{money(amount)}</strong>
              </div>
            ))}
        </div>
      )}
    </article>
  </section>
)}
        {/* TRANSACTIONS PAGE */}
        {active === 'Transactions' && (
          <section className="accounts-page">
            <div className="accounts-intro">
              <div>
                <span className="eyebrow">HOUSEHOLD MONEY MOVEMENT</span>
                <h2>Manage Transactions</h2>
                <p>Keep track of every dollar coming in and going out.</p>
              </div>
            </div>

            {/* ADD TRANSACTION FORM */}
            <div className="form-panel">
              <div className="form-panel-heading">
                <span className="eyebrow">RECORD MONEY MOVEMENT</span>
                <h3>Add a transaction</h3>
                <p>Enter the details below to update your household accounts.</p>
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  addTransaction()
                }}
              >
                <div className="form-grid">
                  <div className="form-field full-width">
                    <label htmlFor="transaction-description">
                      Description
                    </label>
                    <input
                      id="transaction-description"
                      value={transactionDescription}
                      onChange={(event) =>
                        setTransactionDescription(event.target.value)
                      }
                      placeholder="e.g. Weekly groceries"
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="transaction-type">
                      Transaction type
                    </label>
                    <select
                      id="transaction-type"
                      value={transactionType}
                      onChange={(event) =>
                        setTransactionType(
                          event.target.value as Transaction['type']
                        )
                      }
                    >
                      <option value="Expense">Expense</option>
                      <option value="Income">Income</option>
                      <option value="Transfer">Transfer</option>
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="transaction-category">
                      Category
                    </label>
                    <select
                      id="transaction-category"
                      value={transactionCategory}
                      onChange={(event) =>
                        setTransactionCategory(event.target.value)
                      }
                    >
                      {transactionCategories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="transaction-amount">
                      Amount (AUD)
                    </label>
                    <input
                      id="transaction-amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={transactionAmount}
                      onChange={(event) =>
                        setTransactionAmount(event.target.value)
                      }
                      placeholder="0.00"
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="transaction-date">
                      Transaction date
                    </label>
                    <input
                      id="transaction-date"
                      type="date"
                      value={transactionDate}
                      onChange={(event) =>
                        setTransactionDate(event.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="transaction-account">
                      {transactionType === 'Income'
                        ? 'Received into'
                        : 'Paid from'}
                    </label>
                    <select
                      id="transaction-account"
                      value={transactionAccount}
                      onChange={(event) =>
                        setTransactionAccount(event.target.value)
                      }
                    >
                      {bankAccounts.map((account) => (
                        <option key={account} value={account}>
                          {account}
                        </option>
                      ))}
                    </select>
                  </div>

                  {transactionType === 'Transfer' && (
                    <div className="form-field">
                      <label htmlFor="destination-account">
                        Transfer to
                      </label>
                      <select
                        id="destination-account"
                        value={destinationAccount}
                        onChange={(event) =>
                          setDestinationAccount(event.target.value)
                        }
                      >
                        {bankAccounts.map((account) => (
                          <option key={account} value={account}>
                            {account}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="form-actions">
                  <button className="primary-action" type="submit">
                    + Save transaction
                  </button>
                </div>
              </form>
            </div>

            {/* TRANSACTION HISTORY */}
            <div className="form-panel">
              <div className="form-panel-heading">
                <span className="eyebrow">YOUR HOUSEHOLD ACTIVITY</span>
                <h3>Transaction history</h3>
                <p>
                  Review your recorded income, expenses and account transfers.
                </p>
              </div>

              {transactions.length === 0 ? (
                <div className="empty-state">
                  No transactions recorded yet. Add your first transaction
                  above.
                </div>
              ) : (
                <div className="transaction-history">
                  {transactions.map((transaction) => (
                    <div
                      className="transaction-row"
                      key={transaction.id}
                    >
                      <div className="transaction-details">
                        <strong>{transaction.description}</strong>
                        <p>
                          {formatDate(transaction.date)} · {transaction.category}
                        </p>
                        <p>
                          {transaction.type === 'Transfer'
                            ? `${transaction.account} → ${transaction.destination}`
                            : transaction.account}
                        </p>
                      </div>

                      <div
                        className={`transaction-amount ${
                          transaction.type === 'Income'
                            ? 'transaction-income'
                            : transaction.type === 'Expense'
                              ? 'transaction-expense'
                              : 'transaction-transfer'
                        }`}
                      >
                        {transaction.type === 'Expense' ? '−' : transaction.type === 'Income' ? '+' : ''}
                        {money(transaction.amount)}
                      </div>

                      <button
                        className="delete-action"
                        type="button"
                        onClick={() => deleteTransaction(transaction)}
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}


        {/* PLACEHOLDER PAGES */}
       {active !== 'Dashboard' &&
  active !== 'Accounts' &&
  active !== 'Transactions' &&
  active !== 'Goals & Savings' &&
  active !== 'Debt Manager' &&
  active !== 'Future Planner' &&
  active !== 'Investments' &&
  active !== 'Backup & Restore' &&
  active !== 'Budgets' && (
  
            <div className="section-notice">
              <strong>{active}</strong>
              <p>
                This section is part of our development plan. We'll build its
                functionality in upcoming stages.
              </p>
              <button onClick={() => setActive('Dashboard')}>
                Return to dashboard
              </button>
            </div>
          )}

        {/* DASHBOARD */}
        {active === 'Dashboard' && (
          <>
            <section className="welcome-banner">
              <div>
                <span className="banner-tag">✦ YOUR HOUSEHOLD OVERVIEW</span>
                <h2>
                  Build a future
                  <br />
                  you can look forward to.
                </h2>
                <p>
                  Understand your money today. Plan for what comes next.
                </p>
              </div>
              <div className="banner-art" aria-hidden="true">
                <div className="art-circle circle-one" />
                <div className="art-circle circle-two" />
                <div className="art-chart">↗</div>
                <div className="art-sparkle">✦</div>
              </div>
            </section>

            <section className="metric-grid">
              <article className="metric-card primary-metric">
                <div className="metric-top">
                  <span>HOUSEHOLD INCOME</span>
                  <span className="metric-icon green">↗</span>
                </div>
                <strong>{money(totalIncome)}</strong>
                <small>Monthly combined income</small>
              </article>

              <article className="metric-card">
                <div className="metric-top">
                  <span>TOTAL EXPENSES</span>
                  <span className="metric-icon orange">↘</span>
                </div>
                <strong>{money(totalExpenses)}</strong>
                <small>Monthly spending</small>
              </article>

              <article className="metric-card">
                <div className="metric-top">
                  <span>SAVINGS</span>
                  <span className="metric-icon blue">◎</span>
                </div>
                <strong>{money(savings)}</strong>
                <small>Net transfers to savings accounts</small>
              </article>

              <article className="metric-card highlight-metric">
                <div className="metric-top">
                  <span>MONEY REMAINING</span>
                  <span className="metric-icon purple">✦</span>
                </div>
                <strong>{money(remaining)}</strong>
                <small>After expenses and savings</small>
              </article>
            </section>

            <section className="content-grid">
              <article className="panel spending-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">WHERE YOUR MONEY GOES</span>
                    <h3>Monthly spending</h3>
                  </div>
                  <span className="period-pill">Monthly</span>
                </div>

                <div className="spending-total">{money(totalExpenses)}</div>
                <div className="progress-track">
                  {expenses.map((expense) => (
                    <div
                      key={expense.name}
                      style={{
                        width: `${(expense.amount / totalExpenses) * 100}%`,
                        backgroundColor: expense.color,
                      }}
                    />
                  ))}
                </div>

                <div className="expense-list">
                  {expenses.map((expense) => (
                    <div className="expense-row" key={expense.name}>
                      <div className="expense-name">
                        <span className="expense-icon">{expense.icon}</span>
                        <div>
                          <strong>{expense.name}</strong>
                          <small>{expense.category}</small>
                        </div>
                      </div>
                      <strong>{money(expense.amount)}</strong>
                    </div>
                  ))}
                </div>
              </article>

              <article className="panel future-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">LOOKING AHEAD</span>
                    <h3>Our future planner</h3>
                  </div>
                  <span className="future-icon">✧</span>
                </div>

                <div className="future-illustration">
                  <div className="future-sun" />
                  <div className="future-line" />
                  <span className="future-star">✦</span>
                  <span className="future-mountain">⌁</span>
                </div>

                <h4>Your future starts with today's decisions.</h4>
                <p>
                  Explore savings projections, debt-free dates and what-if
                  scenarios.
                </p>
                <button
                  className="planner-button"
                  onClick={() => setActive('Future Planner')}
                >
                  Explore future planning <span>→</span>
                </button>
              </article>
            </section>

            <section className="bottom-grid">
              <article className="panel goals-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">
                      YOUR FINANCIAL MILESTONES
                    </span>
                    <h3>Savings goals</h3>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setActive('Goals & Savings')}
                  >
                    View all →
                  </button>
                </div>
                <div className="empty-goal">
                  <div className="goal-symbol">◎</div>
                  <div>
                    <strong>Your goals start here</strong>
                    <p>
                      Set your first savings target and track your progress
                      together.
                    </p>
                  </div>
                </div>
              </article>

              <article className="panel debt-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">TAKE CONTROL</span>
                    <h3>Debt management</h3>
                  </div>
                  <span className="debt-icon">◇</span>
                </div>
                <p>
                  Track loans, interest rates and repayments. Work towards
                  becoming debt-free.
                </p>
                <button
                  className="text-button"
                  onClick={() => setActive('Debt Manager')}
                >
                  Explore debt manager →
                </button>
              </article>
            </section>

            <footer className="dashboard-footer">
              <span>BAKER'S BUDGET REALITY</span>
              <span>YOUR MONEY. YOUR GOALS. YOUR FUTURE.</span>
            </footer>
          </>
        )}
      </main>
    </div>
  )
}

export default App
