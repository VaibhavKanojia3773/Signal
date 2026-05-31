import { coralQuery } from '@/coral/client'
import { generateEditorial } from '@/lib/groq'

const CALENDAR_SQL = [
  "SELECT e.summary, e.start_time, e.end_time,",
  "  CASE WHEN LOWER(e.summary) LIKE '%class%' OR LOWER(e.summary) LIKE '%lecture%' THEN 'class'",
  "       WHEN LOWER(e.summary) LIKE '%assignment%' OR LOWER(e.summary) LIKE '%due%' THEN 'assignment'",
  "       WHEN LOWER(e.summary) LIKE '%test%' OR LOWER(e.summary) LIKE '%exam%' THEN 'exam'",
  "       WHEN LOWER(e.summary) LIKE '%meeting%' OR LOWER(e.summary) LIKE '%sync%' THEN 'meeting'",
  "       WHEN LOWER(e.summary) LIKE '%birthday%' THEN 'birthday'",
  "       WHEN LOWER(e.summary) LIKE '%notice%' OR LOWER(e.summary) LIKE '%announcement%' THEN 'notice'",
  "       ELSE 'event' END AS category",
  "FROM google_calendar.events e",
  "WHERE DATE(e.start_time) BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '14 days'",
  "  AND e.status != 'cancelled' ORDER BY e.start_time ASC LIMIT 20",
].join('\n')

type MockRow = {
  summary: string
  start_time: string
  end_time: string
  category: string
  location?: string | null
  professor?: string
  notes?: string
  submission_url?: string
  _mock: boolean
}

function getStudentMockData(): MockRow[] {
  const now = new Date()
  const today = (h: number, m = 0) => { const d = new Date(now); d.setHours(h, m, 0, 0); return d.toISOString() }
  const inDays = (n: number, h = 9, m = 0) => { const d = new Date(now); d.setDate(d.getDate() + n); d.setHours(h, m, 0, 0); return d.toISOString() }

  return [
    { summary: 'Machine Learning Fundamentals', start_time: today(10, 0), end_time: today(11, 30), category: 'class', location: 'Lecture Hall B-204', professor: 'Dr. Sharma', notes: 'Topic: Gradient Descent & Backpropagation. Bring derivation notes.', _mock: true },
    { summary: 'OS Lab Assignment — Process Scheduling', start_time: today(23, 59), end_time: today(23, 59), category: 'assignment', notes: 'Implement Round Robin & Priority Scheduling in C. Submit on Moodle.', submission_url: '#', _mock: true },
    { summary: 'Project Sync — WeMakeDevs Hackathon', start_time: today(14, 0), end_time: today(15, 30), category: 'meeting', location: 'Google Meet', notes: 'Demo THE DIFF progress. Prepare 3-min walkthrough.', _mock: true },
    { summary: 'Deep Learning Lab', start_time: inDays(1, 9), end_time: inDays(1, 11), category: 'class', location: 'CS Lab 3, 2nd Floor', professor: 'Dr. Gupta', notes: 'PyTorch: Train ResNet-18 on CIFAR-10. Pre-install torchvision.', _mock: true },
    { summary: 'Database Management Lecture', start_time: inDays(1, 11), end_time: inDays(1, 12), category: 'class', location: 'Room 401-A', professor: 'Prof. Verma', notes: 'Topic: Query Optimization & Indexing. Chapter 15.', _mock: true },
    { summary: 'ML Research Symposium — Registrations Open', start_time: inDays(1, 0), end_time: inDays(1, 0), category: 'notice', location: 'CS Department', notes: 'Submit abstract by June 3. Present your ML project. Cash prizes for top 3.', _mock: true },
    { summary: 'Computer Networks — Unit Test', start_time: inDays(2, 10), end_time: inDays(2, 12), category: 'exam', location: 'Exam Hall A', notes: 'Chapters 1–6: OSI Model, TCP/IP, Subnetting, Routing Protocols.', _mock: true },
    { summary: 'WeMakeDevs Hackathon Deadline 🚀', start_time: inDays(1, 23, 59), end_time: inDays(1, 23, 59), category: 'assignment', notes: 'Submit: GitHub repo + demo video + blog post + Discord showcase.', _mock: true },
    { summary: "Priya's Birthday 🎂", start_time: inDays(3, 0), end_time: inDays(3, 0), category: 'birthday', notes: 'Send gift! She loves Figma stickers and coffee vouchers.', _mock: true },
    { summary: 'Deep Learning Assignment — Attention Mechanism', start_time: inDays(3, 23, 59), end_time: inDays(3, 23, 59), category: 'assignment', notes: 'Implement Scaled Dot-Product Attention from scratch. No nn.MultiheadAttention.', submission_url: '#', _mock: true },
    { summary: 'End Semester Exam Schedule Released', start_time: inDays(4, 0), end_time: inDays(4, 0), category: 'notice', location: 'College Portal', notes: 'CS Dept exams start June 15. Check portal for your subject schedule. Download timetable PDF.', _mock: true },
    { summary: 'Operating Systems Quiz — Chapter 7', start_time: inDays(4, 14), end_time: inDays(4, 15), category: 'exam', location: 'Room 302', notes: 'Deadlocks, Memory Management, Virtual Memory. Short answer format.', _mock: true },
    { summary: 'Study Group — Graph Algorithms', start_time: inDays(5, 16), end_time: inDays(5, 18), category: 'meeting', location: 'Library Reading Room 2', notes: 'With Arjun and Riya. Cover DFS, BFS, Dijkstra before Networks exam.', _mock: true },
    { summary: 'Internship Fair — Google · Microsoft · Flipkart', start_time: inDays(10, 10), end_time: inDays(10, 17), category: 'notice', location: 'Campus Auditorium', notes: 'Pre-register by June 8. Bring updated resume and GitHub portfolio link. Business casual dress code.', _mock: true },
    { summary: "Mom's Anniversary 💐", start_time: inDays(11, 0), end_time: inDays(11, 0), category: 'birthday', notes: 'Order flowers in advance. Family dinner at 7pm.', _mock: true },
  ]
}

export async function GET() {
  const coralResult = await coralQuery(CALENDAR_SQL, 30 * 60)
  const isReal = !coralResult.error && coralResult.rows.length > 0
  const rows = isReal ? coralResult.rows : getStudentMockData()

  const editorial = await generateEditorial('briefing', rows.slice(0, 4).map(r => ({
    type: (r as Record<string, unknown>).category as string,
    detail: (r as Record<string, unknown>).summary as string,
    ts: (r as Record<string, unknown>).start_time as string,
  })))

  return Response.json({ rows, editorial, is_mock: !isReal,
    meta: { sources: isReal ? ['google_calendar'] : ['mock'] } })
}
