import { IC } from './icons.js'

export default function Icon({ name }) {
  return <svg className="ico" viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: IC[name] || IC.target }} />
}

const BY_PLATFORM = {
  'Meta Ads (Facebook and Instagram)': 'share',
  'Google Ads': 'search',
  'YouTube Ads': 'play',
  'Influencer Marketing': 'star',
  'Newspaper Advertising': 'news',
  'Outdoor Advertising (Banners and Hoardings)': 'board',
  'Marketing Agencies': 'brief',
}
export const PlatformIcon = ({ platform }) => <Icon name={BY_PLATFORM[platform] || 'target'} />
