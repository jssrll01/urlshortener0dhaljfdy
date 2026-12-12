import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState } from '../components/States.jsx'

export default function NotFound() {
  return (
    <div className="card">
      <EmptyState
        icon={Compass}
        title="Page not found"
        text="That page does not exist."
        action={<Link to="/" className="btn btn-primary">Back home</Link>}
      />
    </div>
  )
}
