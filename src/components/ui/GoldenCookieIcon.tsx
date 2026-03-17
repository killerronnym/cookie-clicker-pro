import React from 'react';
import { cn } from '@/lib/utils';

interface GoldenCookieIconProps {
    className?: string;
}

const GoldenCookieIcon: React.FC<GoldenCookieIconProps> = ({ className }) => {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={cn("w-5 h-5", className)}
        >
            <circle cx="12" cy="12" r="10" fill="url(#golden-gradient)" />
            <circle cx="12" cy="12" r="8" fill="url(#golden-accent)" fillOpacity="0.3" />

            {/* Texture: Chocolate Chips but as golden sparkles */}
            <circle cx="8" cy="8" r="1.2" fill="#92400E" />
            <circle cx="16" cy="10" r="1.5" fill="#92400E" />
            <circle cx="10" cy="15" r="1" fill="#92400E" />
            <circle cx="15" cy="16" r="1.3" fill="#92400E" />
            <circle cx="12" cy="11" r="0.8" fill="#92400E" />

            {/* Glossy Reflection */}
            <path
                d="M6 10C6 7.79086 7.79086 6 10 6"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeOpacity="0.6"
            />

            <defs>
                <radialGradient id="golden-gradient" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(12 12) rotate(45) scale(12)">
                    <stop stopColor="#FDE68A" /> {/* amber-200 */}
                    <stop offset="0.5" stopColor="#F59E0B" /> {/* amber-500 */}
                    <stop offset="1" stopColor="#B45309" /> {/* amber-700 */}
                </radialGradient>
                <radialGradient id="golden-accent" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(10 10) rotate(45) scale(8)">
                    <stop stopColor="white" />
                    <stop offset="1" stopColor="transparent" />
                </radialGradient>
            </defs>
        </svg>
    );
};

export default GoldenCookieIcon;
