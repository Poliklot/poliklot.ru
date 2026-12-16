import React from 'react';
import {Icon} from '@gravity-ui/uikit';
import {
    ArrowUpRight,
    Briefcase,
    Cpu,
    Database,
    LayoutCells,
    LogoGithub,
    Rocket,
    Server,
    ShieldKeyhole,
    Smartphone,
    Wrench,
} from '@gravity-ui/icons';

type IconName = 'frontend' | 'backend' | 'devsecops' | 'ai' | 'mobile' | 'quality' | 'github' | 'briefcase' | 'delivery' | 'auth';

const iconMap = {
    frontend: LayoutCells,
    backend: Database,
    devsecops: Server,
    ai: Cpu,
    mobile: Smartphone,
    quality: Wrench,
    github: LogoGithub,
    briefcase: Briefcase,
    delivery: Rocket,
    auth: ShieldKeyhole,
} as const;

export function GravityIcon({name, size = 24, className}: {name: IconName; size?: number; className?: string}) {
    return <Icon data={iconMap[name]} size={size} className={className} />;
}

export function LinkArrow() {
    return <ArrowUpRight width="1em" height="1em" className="link-arrow" aria-hidden="true" focusable="false" />;
}
