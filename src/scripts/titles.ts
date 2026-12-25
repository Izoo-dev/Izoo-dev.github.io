// Titles are split into lines and a light passes over each line once. Lines only: Arabic letters
// must stay joined, and a screen reader still gets whole words.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

export function titles(calm: boolean) {
  for (const title of document.querySelectorAll<HTMLElement>('[data-title]')) {
    const hero = title.classList.contains('hero-title');
    if (calm) { title.classList.add('is-split'); continue; }
    const parts = title.querySelectorAll<HTMLElement>('.l');
    let seen = false;
    SplitText.create(parts.length ? parts : title, {
      type: 'lines', linesClass: 'lit-line', aria: 'none', autoSplit: true,
      onSplit(self) {
        title.classList.add('is-split');
        if (seen) return;
        gsap.set(self.lines, { '--lit': 0 });
        return gsap.to(self.lines, {
          '--lit': 1, duration: hero ? 1.5 : 1.15, delay: hero ? 0.35 : 0, stagger: 0.14, ease: 'power2.inOut',
          onComplete: () => { seen = true; },
          scrollTrigger: hero ? undefined : { trigger: title, start: 'top 84%', once: true },
        });
      },
    });
  }
}
