import learnerPhoto from './assets/persona-learning.png'
import designerPhoto from './assets/persona-remapping.png'
import { SoftwareMark } from './SoftwareMark'

export function PersonaComparison() {
  return <div className="persona-comparison">
    <p className="persona-section-label">User personas</p>
    <div className="persona-grid">
      <article className="persona-profile">
        <img src={learnerPhoto} width="1180" height="1178" alt="A woman working at a desk with a mouse and keyboard." loading="lazy" />
        <div>
          <h3>Learning a new design app</h3>
          <p>If you’re learning <SoftwareMark app="illustrator" /> shortcuts, Crosskey shows you the new keys when you press a familiar <SoftwareMark app="figma" /> shortcut.</p>
          <span className="persona-mode">Learning mode</span>
        </div>
      </article>
      <article className="persona-profile">
        <img src={designerPhoto} width="1160" height="1170" alt="A man wearing headphones while working at a computer." loading="lazy" />
        <div>
          <h3>Working with familiar shortcuts</h3>
          <p>If you want to use <SoftwareMark app="figma" /> shortcuts in <SoftwareMark app="illustrator" />, Crosskey remaps the supported ones so you can work without relearning the keys.</p>
          <span className="persona-mode">Remapping mode</span>
        </div>
      </article>
    </div>
  </div>
}
