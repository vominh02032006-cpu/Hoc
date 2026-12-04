import { getSession } from '@/lib/auth'

export async function GET() {
  const session = await getSession()
  if (!session || session.role !== 'teacher') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Generate CSV template
  const headers = 'subject,topic,difficulty,question_text,option_a,option_b,option_c,option_d,correct_answer,explanation'
  const rows = [
    'math,Đại số - Phương trình bậc 1,easy,Giải phương trình: x + 5 = 10,x = 3,x = 5,x = 7,x = 10,B,Chuyển vế: x = 10 - 5 = 5',
    'english,Grammar - Present Simple,easy,She ___ to school every morning.,go,goes,going,gone,B,"She" (ngôi 3 số ít) → goes',
    'math,Hình học - Diện tích,medium,Hình chữ nhật dài 6cm rộng 4cm có diện tích?,20cm²,24cm²,28cm²,32cm²,B,S = dài × rộng = 6 × 4 = 24cm²',
    'english,Grammar - Past Simple,medium,They ___ to cinema last night.,go,goes,gone,went,D,Last night → quá khứ. go → went',
  ]
  const csv = [headers, ...rows].join('\n')

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="mau-cau-hoi.csv"',
    },
  })
}
