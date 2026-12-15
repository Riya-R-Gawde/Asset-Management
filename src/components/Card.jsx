// A white box. "children" means whatever you put between <Card> and </Card>.
export default function Card({ children, className = '' }) {
  return <div className={`card ${className}`}>{children}</div>
}
