import { render } from 'preact'
import '@fontsource-variable/inter'
import './base.css'
import { Rows } from './rows.jsx'

function App() {
  return <main><Rows /></main>
}

render(<App />, document.getElementById('app'))
