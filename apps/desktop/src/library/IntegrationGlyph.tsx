import { Globe2, Search } from 'lucide-react'
/** Official, unmodified service artwork; decorative and independent of availability. */
export function IntegrationGlyph({ service }: { service: string }) {
  const asset = ({ drive: 'drive', calendar: 'calendar', mail: 'gmail' } as Record<string, string>)[service]
  return <span className="integration-glyph" aria-hidden="true">{asset ? <img src={`./brand/google-${asset}.svg`} alt="" draggable={false} /> : service === 'search' ? <Search /> : <Globe2 />}</span>
}
