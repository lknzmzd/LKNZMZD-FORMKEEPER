import {renderToStaticMarkup} from 'react-dom/server'
import type {ReactNode} from 'react'
import {ArrowRight,ArrowUpRight,Check,ChevronDown,Chrome,CirclePlay,Download,FileText,Globe2,History,LockKeyhole,Menu,MousePointerClick,PencilLine,Plug,RefreshCw,RotateCcw,ShieldCheck,Sparkle,X} from 'lucide-react'
import {Folder} from '../src/Artwork'
import {version} from '../public/manifest.json'

const repo='https://github.com/lknzmzd/LKNZMZD-FORMKEEPER'
const zip='/downloads/LKNZMZD-FormKeeper-Chrome.zip'
const brand=<a className="brand" href="/"><img src="/mark.svg" height="36" width="36" alt=""/>FormKeeper</a>
function Page({title,children,home=false}:{title:string,children:ReactNode,home?:boolean}){
  return <html lang="en"><head>
    <meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
    <title>{title+' · FormKeeper'}</title>
    <meta name="description" content="Keep unfinished forms in Chrome. Save drafts on sites you choose, restore empty fields and manage saved work on this device."/>
    <meta name="theme-color" content="#103d35"/>
    {home&&<meta name="formkeeper-website" content="1"/>}
    <link rel="icon" href="/mark.svg"/><link rel="stylesheet" href="/site.css"/>
    <script defer src="/site.js"></script>
  </head><body data-formkeeper-ignore="">
    <a className="skip" href="#main">Skip to content</a>
    <header className="shell header">
      {brand}
      <nav id="nav" aria-label="Main"><a href="/#how">How it works</a><a href="/guide/">User guide</a><a href="/privacy/">Privacy</a></nav>
      <a className="btn compact" href={zip}><Download/> Get extension</a>
      <button id="menu" aria-label="Toggle navigation" aria-controls="nav" aria-expanded="false"><Menu/></button>
    </header>
    <main id="main">{children}</main>
    <footer><div className="shell footer">{brand}<span>LKNZMZD · v{version}</span>
      <nav aria-label="Footer"><a href="/guide/">Guide</a><a href="/privacy/">Privacy</a><a href="/demo/">Demo</a>
        <a href={repo}>GitHub <ArrowUpRight size={14}/></a></nav>
    </div></footer>
  </body></html>
}

function Preview(){
  return <div className="scene" aria-label="Interactive example of restoring a project brief">
    <div className="glow"/><div className="orbit"/><div className="orbit inner"/>
    <Sparkle className="spark a"/><Sparkle className="spark b"/><Sparkle className="spark c"/>
    <div className="browser">
      <div className="toolbar">
        <div className="dots"><i/><i/><i/></div>
        <div className="address"><LockKeyhole size={12}/>studio.example/brief</div>
        <button id="refresh" title="Simulate a page refresh" aria-label="Refresh sample form"><RefreshCw size={17}/></button>
      </div>
      <div className="form">
        <div className="brief"><div><PencilLine size={21}/></div>Project brief</div>
        <div className="field-name">Project title</div>
        <div className="sample short"><span>Spring collection</span></div>
        <div className="field-name">Description</div>
        <div className="sample long"><span>Design a new visual identity with soft colors and playful illustrations.<i/></span></div>
      </div>
    </div>
    <div className="sticker" aria-hidden="true"><Folder/></div>
    <div className="snapshot">
      <div className="saved-icon"><Check/></div>
      <div role="status"><strong id="save-title">Draft saved</strong><small id="save-sub">2 fields · Just now</small></div>
      <button id="try-restore"><RotateCcw size={15}/><span>Restore</span></button>
    </div>
  </div>
}
function Connection(){
  return <dialog id="connect" aria-labelledby="modal-heading">
    <div className="dialog-top"><div className="tile"><Plug/></div><button id="close" aria-label="Close setup"><X/></button></div>
    <h2 id="modal-heading">Connect this browser</h2>
    <p>Link the website once to open your private dashboard from here.</p>
    <ol>
      <li><b>Install FormKeeper v{version}</b><p>Already installed? Continue to step 2. Otherwise, <a href={zip}>download the ZIP</a> and follow the <a href="/guide/#install" target="_blank" rel="noopener">installation guide</a>.</p></li>
      <li><b>Open FormKeeper in Chrome</b><p>Keep this page open. Click the extensions puzzle icon in your toolbar, then choose FormKeeper.</p></li>
      <li><b>Choose “Link website”</b><p>Check that the address matches <strong id="site-host"/> and approve access. Return here and click <b>Open dashboard</b>.</p></li>
    </ol>
    <div className="tip"><ShieldCheck size={19}/> The website can open the dashboard. Your saved text stays inside the extension.</div>
    <a className="help" href="/guide/#connect">Connection help <ArrowRight size={15}/></a>
  </dialog>
}
function Home(){
  return <Page title="Recover unfinished forms in Chrome" home>
    <section className="shell hero">
      <div className="copy">
        <div className="eyebrow"><Chrome size={16}/> Chrome extension <i/> v{version}</div>
        <h1>Pick up where<br/>you <em>left off.<svg viewBox="0 0 310 25" preserveAspectRatio="none" aria-hidden="true"><path d="M3 19 Q116 -6 306 12 Q314 15 302 18 Q158 10 5 24Z"/></svg></em></h1>
        <p>FormKeeper saves unfinished forms in Chrome. After a refresh or a closed tab, restore just the fields you need.</p>
        <div className="actions">
          <button className="btn primary" id="fk-connect"><Plug/><span>Connect FormKeeper</span></button>
          <a className="btn secondary" href="/demo/"><CirclePlay/> Try demo</a>
        </div>
        <div className="reassurance" role="status"><LockKeyhole size={15}/><span id="status">Saved on this device. No account needed.</span></div>
        <noscript>Turn on JavaScript to connect, or open the user guide for manual setup.</noscript>
      </div>
      <Preview/>
    </section>
    <section id="how" className="steps"><div className="shell">
      <div className="step"><div className="tile"><Globe2/></div><div><h2>Choose your sites</h2><p>Turn on autosave only where you want it, right from the toolbar.</p></div></div>
      <div className="step"><div className="tile lilac"><History/></div><div><h2>Keep a local draft</h2><p>Leave the page and come back later. Choose 1, 7 or 30 days of storage.</p></div></div>
      <div className="step"><div className="tile sand"><MousePointerClick/></div><div><h2>Restore with a click</h2><p>Fill matching empty fields while keeping your newer edits intact.</p></div></div>
    </div></section>
    <section className="shell questions">
      <div><h2>Good to know</h2><a className="help" href="/guide/">Read the user guide <ArrowRight size={16}/></a></div>
      <div className="faq">
        <details><summary>Do I need to connect the website?<ChevronDown/></summary><p>No. You can use the extension directly from Chrome. Linking adds a shortcut from this page to your private draft dashboard.</p></details>
        <details><summary>Which fields are saved?<ChevronDown/></summary><p>FormKeeper recognizes many named text boxes, text areas and simple dropdowns. It skips passwords, payment fields and other sensitive patterns. Avoid entering secrets in general text fields.</p></details>
        <details><summary>Can I recover a draft on another device?<ChevronDown/></summary><p>Drafts stay in the Chrome profile that created them. They do not sync across devices or go to this website.</p></details>
      </div>
    </section>
    <Connection/>
  </Page>
}
function Guide(){
  return <Page title="User guide">
    <article className="article">
      <div className="eyebrow"><FileText size={16}/> User guide</div>
      <h1>Get started with FormKeeper</h1>
      <p className="intro">Use desktop Chrome 120 or later. Try the <a href="/demo/">interactive demo</a> first if you want to practice without installing anything.</p>
      <nav aria-label="Guide sections"><a href="#install">Install</a><a href="#connect">Connect</a><a href="#save">Save &amp; restore</a><a href="#help">Troubleshoot</a></nav>
      <h2 id="install">Install the extension</h2>
      <ol>
        <li><a href={zip}>Download the Chrome ZIP</a> and extract it to a permanent folder. The folder should contain <code>manifest.json</code>.</li>
        <li>Type <code>chrome://extensions</code> in Chrome’s address bar and enable <b>Developer mode</b>.</li>
        <li>Click <b>Load unpacked</b> and choose the extracted folder. Pin FormKeeper using the extensions puzzle icon.</li>
      </ol>
      <p>For an update, keep the same profile and folder. Back up important work, replace the files and click <b>Reload</b> on the extension card. Removing the extension can erase your drafts.</p>
      <h2 id="connect">Connect the website</h2>
      <p>Open the <a href="/#connect-formkeeper">connection guide</a>. With that page active, open FormKeeper from the Chrome toolbar. Confirm the domain, click <b>Link website</b> and approve Chrome’s site access prompt. Click <b>Open dashboard</b> on the homepage.</p>
      <p>The shortcut opens a separate extension tab. Search, copy and delete saved fields there. To fill a live form, return to its original page. You can link one website per browser profile. Use <b>Settings → Connected website → Disconnect</b> to remove it.</p>
      <h2 id="save">Save and restore a form</h2>
      <ol>
        <li>Open a trusted HTTPS form and select <b>Enable for this site</b> in the extension. Start typing after Chrome grants access.</li>
        <li>Check the saved field count in FormKeeper. If you lose the page, reopen the exact same address and confirm you are using the right account.</li>
        <li>Click <b>Restore draft</b>, or open a draft, check the fields you need and select <b>Restore selected</b>. Only matching empty fields are filled.</li>
      </ol>
      <h2 id="help">Troubleshooting</h2>
      <p><b>The connection guide keeps appearing.</b> Use the same Chrome profile for the website and extension. Check that the extension is enabled and at least v1.2.0. Refresh the homepage and repeat the linking steps. Reconnect if the website address changed.</p>
      <p><b>I see an autosave switch instead of Link website.</b> Return to the homepage, click <b>Connect FormKeeper</b> and leave that guide open while opening the toolbar popup. Turn off autosave for the companion site if previously enabled.</p>
      <p><b>A field is missing.</b> Check the original URL, expiry and site access. FormKeeper skips sensitive, unsupported and ambiguous controls. If a form has changed, copy any remaining saved text from its draft.</p>
      <p><b>Need help?</b> <a href={repo+'/issues'}>Report an issue on GitHub</a> using fictional examples. Never include your real drafts or personal details.</p>
    </article>
  </Page>
}
function Privacy(){
  return <Page title="Privacy">
    <article className="article">
      <div className="eyebrow"><ShieldCheck size={16}/> Privacy</div>
      <h1>Your drafts stay in Chrome.</h1>
      <p className="intro">You decide where autosave runs. The website and extension have separate roles.</p>
      <h2>What the website does</h2>
      <p>This site serves downloads, documentation and an in-memory demo. It uses no analytics scripts, advertising cookies or draft upload endpoint. The hosting provider processes ordinary web requests, which can include your IP address and requested path.</p>
      <p>After you link the site, the homepage button can open a private extension tab. The page receives connection and launch status only. It cannot list, read, restore or delete your drafts. Linking does not turn on form capture.</p>
      <h2>What the extension saves</h2>
      <p>Recognized form values and field identifiers are encrypted in your browser profile. The key stays in that profile too. Someone with access to the profile can use the extension to read saved text. Site origins, field counts, timestamps and page hashes are stored as metadata.</p>
      <p>Filtering skips sensitive patterns, including passwords and payment fields. It cannot identify every secret in ordinary text. Only enable trusted websites. A site can read any values you choose to restore, and a copied field goes to your clipboard.</p>
      <h2>Your controls</h2>
      <p>Choose 1, 7 or 30 days of retention per field, turn off autosave, disconnect the website or remove saved drafts in FormKeeper. Disconnecting leaves your local drafts intact. To erase the draft store and its key, choose <b>Settings → Delete all drafts</b>.</p>
      <p>Read the <a href={repo+'/blob/main/PRIVACY.md'}>extension privacy notes</a> for permissions and limitations. <a href="/NOTICE.txt">Third-party notices</a>.</p>
    </article>
  </Page>
}
function Missing(){
  return <Page title="Page not found"><article className="article"><div className="eyebrow">404</div><h1>Page not found</h1><a href="/">Return to FormKeeper</a></article></Page>
}
export const pages=Object.fromEntries(Object.entries({
  'index.html':<Home/>, 'guide/index.html':<Guide/>, 'privacy/index.html':<Privacy/>, '404.html':<Missing/>
}).map(([name,node])=>[name,'<!doctype html>'+renderToStaticMarkup(node)]))
