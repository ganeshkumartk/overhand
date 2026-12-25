import { PHOTOS } from '@/components/photo';
import { Crumbs } from '@/components/ui';
import { meta } from '@/lib/seo';
export const metadata = meta('/photo-credits', 'Pictures', 'Credits for the pictures on this site.', { robots: { index: false } });
export default function Page() {
  return <><Crumbs trail={[['Pictures']]} /><section className="wrap pt-2.5 pb-band"><div className="prose"><h1>Pictures</h1><p className="text-lead">The cabinet, the boxes and the originals are studio pictures we made ourselves in 3D, using scanned materials and some scanned objects from Poly Haven (CC0). The everyday goods are free-licence photographs by the people below. They show the kind of piece and not the exact one, and we will replace them with our own.</p></div><div className="mt-7 overflow-x-auto"><table className="sheet"><thead><tr><th>Picture</th><th>Photographer</th><th>Licence</th></tr></thead><tbody>{Object.entries(PHOTOS).filter(([, p]) => p.link).map(([id, p]) => <tr key={id}><td>{p.alt}</td><td><a className="link" href={p.link}>{p.by}</a></td><td>{p.licence}</td></tr>)}</tbody></table></div></section></>;
}
