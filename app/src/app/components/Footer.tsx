import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="border-t border-stone-800 bg-stone-950">
      <div className="wrap py-16">
        <div className="flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="text-center md:text-left">
            <p className="font-serif text-lg text-stone-200">The Eichmann Trial <span className="font-hebrew text-base text-stone-500" lang="he">משפט אייכמן</span></p>
            <p className="text-stone-600 text-xs mt-1">Preserving testimony for future generations</p>
            <div className="flex items-center gap-2 mt-3 justify-center md:justify-start">
              <img 
                src="/holocaust-io-logo.png" 
                alt="Holocaust IO" 
                className="w-5 h-5 rounded-sm"
              />
              <p className="text-stone-600 text-xs">
                Part of{' '}
                <a 
                  href="https://github.com/holocaustio" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-stone-500 hover:text-stone-400 transition-colors underline"
                >
                  Holocaust IO
                </a>
                {' '}— a volunteer-driven technology organization
              </p>
            </div>
          </div>
          
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-2 text-stone-600 text-sm">
            <Link href="/witnesses" className="hover:text-stone-300 transition-colors">Witnesses</Link>
            <Link href="/opening-statement" className="hover:text-stone-300 transition-colors">Opening statement</Link>
            <Link href="/sessions" className="hover:text-stone-300 transition-colors">Sessions</Link>
            <Link href="/verdict" className="hover:text-stone-300 transition-colors">Verdict</Link>
            <Link href="/explore" className="hover:text-stone-300 transition-colors">Explore</Link>
            <Link href="/about" className="hover:text-stone-300 transition-colors">About</Link>
            <Link href="/developers" className="hover:text-stone-300 transition-colors">Developers &amp; API</Link>
            <Link href="/contact" className="hover:text-stone-300 transition-colors">Contact</Link>
            <Link href="/pricing" className="hover:text-stone-300 transition-colors">Pricing</Link>
            <Link href="/privacy" className="hover:text-stone-300 transition-colors">Privacy</Link>
          </div>
        </div>
        
        {/* Feedback message */}
        <div className="mt-8 pt-8 border-t border-stone-800 text-center">
          <p className="text-stone-600 text-xs">
            We make mistakes, we try our best, but if you found a mistake, please email me{' '}
            <a 
              href="mailto:alon.carmel@gmail.com" 
              className="text-stone-500 hover:text-stone-400 transition-colors underline"
            >
              alon.carmel@gmail.com
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
