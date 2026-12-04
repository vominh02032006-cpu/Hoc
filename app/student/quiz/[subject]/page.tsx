import QuizClient from './_components/QuizClient'

export default async function QuizPage(props: PageProps<'/student/quiz/[subject]'>) {
  const { subject } = await props.params
  if (subject !== 'math' && subject !== 'english') {
    return <div className="text-red-600">Môn học không hợp lệ.</div>
  }
  return <QuizClient subject={subject} />
}
