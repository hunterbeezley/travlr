import { redirect } from 'next/navigation'

// "You" is now your own writer page; /you sends you there
export default function ProfilePage() {
  redirect('/you')
}
