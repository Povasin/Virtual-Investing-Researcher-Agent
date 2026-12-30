import {useRef,useState} from 'react';

const documents = [
  'Политика обработки персональных данных',
  'Пользовательское соглашение',
  'Публичная оферта',
] as const;

const socials = [
  {name:'TikTok',url:'https://www.tiktok.com/@vira_invest'},
  {name:'YouTube',url:'https://www.youtube.com/@VIRA-e4l'},
  {name:'Instagram',url:'https://www.instagram.com/vira_investing?hvrq=amluMWR3NjFobGxp&utm_source=qr'},
  {name:'Telegram',url:'https://t.me/vira_investing'},
  {name:'ВКонтакте',url:'https://vk.ru/club243900108'},
];


function SocialIcon({name}:{name:string}){
  const paths:Record<string,React.ReactNode>={
    Telegram:<path d="M22 3 2 10.7l7 2.8L20 5.8 11 15l.3 6 3.2-4 4.5 3.4L22 3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>,
    'ВКонтакте':<path fill="currentColor" d="M12.8 19C5 19 .8 13.7.6 5h4c.1 6.4 2.9 9.1 5 9.6V5h3.8v5.5c2.1-.2 4.4-2.7 5.2-5.5h3.8c-.7 3.4-3.1 5.9-4.9 6.9 1.8.8 4.5 3 5.5 7.1h-4.2c-.9-2.7-3-4.8-5.4-5.1V19h-.6Z"/>,
    TikTok:<path d="M14 3v12.2a4.6 4.6 0 1 1-4.6-4.6m4.6-7.6c.4 3.2 2.3 5.2 5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/>,
    YouTube:<><rect x="2.5" y="5.5" width="19" height="13" rx="4" stroke="currentColor" strokeWidth="1.7" fill="none"/><path fill="currentColor" d="m10 8.5 6 3.5-6 3.5Z"/></>,
    Instagram:<><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.7"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.7"/><circle cx="17.4" cy="6.7" r="1" fill="currentColor"/></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{paths[name]}</svg>;
}

export function SiteFooter(){
  const [documentTitle,setDocumentTitle]=useState<string>('');
  const dialog=useRef<HTMLDialogElement>(null);
  return <footer className="shell footer vira-site-footer" id="app-footer">
    <div className="vira-footer-body">
      <small className="vira-footer-copyright">© {new Date().getFullYear()} VIRA</small>
      <nav className="vira-footer-legal" aria-label="Юридические документы">
        {[documents[0],documents[2],documents[1]].map(title=><button type="button" key={title} onClick={()=>{setDocumentTitle(title);dialog.current?.showModal();}}>{title}</button>)}
      </nav>
      <nav className="vira-footer-socials" aria-label="Социальные сети VIRA">
        {['Telegram','ВКонтакте','TikTok','YouTube','Instagram'].map(name=>{const social=socials.find(s=>s.name===name)!;return <a key={name} href={social.url} target="_blank" rel="noopener noreferrer" aria-label={name} title={name}><SocialIcon name={name}/></a>;})}
      </nav>
    </div>
    <dialog ref={dialog} className="vira-footer-document" aria-labelledby="footer-document-title">
      <h2 id="footer-document-title">{documentTitle}</h2>
      <p>Документ пока не опубликован.</p>
      <form method="dialog"><button type="submit" className="button">Закрыть</button></form>
    </dialog>
  </footer>;
}