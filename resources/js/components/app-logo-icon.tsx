import { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="3" width="6" height="6" rx="1"/>
            <rect x="16" y="3" width="6" height="6" rx="1"/>
            <rect x="9" y="15" width="6" height="6" rx="1"/>
            <line x1="5" y1="9" x2="5" y2="12"/>
            <line x1="19" y1="9" x2="19" y2="12"/>
            <line x1="5" y1="12" x2="12" y2="15"/>
            <line x1="19" y1="12" x2="12" y2="15"/>
        </svg>
    );
}
