import { render } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { createDialKit, createDialRoot } from 'dialkit/vanilla'
import 'dialkit/vanilla/styles.css'
import '@fontsource-variable/inter'
import './base.css'
import { SearchBar } from './components/search-bar.jsx'
import './search-lab.css'

// The bar's motion. DialKit's Save changes writes tuned values back here.
const dials = {
  morph: { type: 'spring', visualDuration: 0.4, bounce: 0.2 },
  thumb: { type: 'spring', visualDuration: 0.3, bounce: 0.15 },
  stretch: [0.06, 0, 0.2, 0.01], // s the thumb's trailing edge waits
  beat: [150, 0, 600, 10], // ms before the row springs back
  rotate: [2.5, 1, 6, 0.1], // s per example
}

const TERMS = [{ term: '202609', label: 'Fall 2026' }, { term: '202701', label: 'Spring 2027' }, { term: '202705', label: 'Summer 2027' }]

function Lab() {
  const [term, setTerm] = useState(TERMS[0].term)
  const [query, setQuery] = useState('')
  const [motion, setMotion] = useState()

  useEffect(() => {
    const root = createDialRoot({ theme: 'light' })
    const kit = createDialKit('Search bar', dials, { id: 'search-bar', persist: true })
    kit.subscribe(setMotion)
    return () => { kit.destroy(); root.destroy() }
  }, [])

  return (
    <main class="search-lab">
      <SearchBar terms={TERMS} term={term} onTerm={setTerm} query={query} onQuery={setQuery} motion={motion} />
    </main>
  )
}

render(<Lab />, document.getElementById('app'))
