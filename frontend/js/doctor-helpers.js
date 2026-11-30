/**
 * Shared frontend helpers for doctor seniority hierarchy ranking and dual consultation fee display.
 */

export function computeDefaultFollowUpFee(initialFee) {
    const num = Number(initialFee);
    if (!Number.isFinite(num) || num <= 0) return 500;
    return Math.max(0, Math.floor((num * 0.5) / 50) * 50);
}

export function getChamberFees(chamber) {
    const fee = Number(chamber?.fee) > 0 ? Number(chamber.fee) : 1000;
    const hasFollowUp =
        chamber?.followUpFee !== undefined &&
        chamber?.followUpFee !== null &&
        chamber?.followUpFee !== '';
    const followUpFee = hasFollowUp
        ? Math.max(0, Number(chamber.followUpFee))
        : computeDefaultFollowUpFee(fee);
    const followUpWindowDays = Number(chamber?.followUpWindowDays) > 0 ? Number(chamber.followUpWindowDays) : 30;
    return { fee, followUpFee, followUpWindowDays };
}

export function getDoctorMinFees(doc) {
    const chambers = doc?.chambers || [];
    if (chambers.length === 0) {
        return { minFee: 1000, minFollowUpFee: 500, followUpWindowDays: 30 };
    }
    const parsed = chambers.map(getChamberFees);
    return {
        minFee: Math.min(...parsed.map((p) => p.fee)),
        minFollowUpFee: Math.min(...parsed.map((p) => p.followUpFee)),
        followUpWindowDays: parsed[0].followUpWindowDays,
    };
}

export function getDoctorHierarchyRank(doc) {
    if (doc?.hierarchyRank && doc?.hierarchyLabel) {
        return { tier: Number(doc.hierarchyRank), label: doc.hierarchyLabel };
    }
    const dText = String(doc?.designation || '').trim();
    const nText = String(doc?.name || '').trim();

    const classify = (txt) => {
        if (!txt) return null;
        if (/\b(?:assistant\s+prof(?:essor)?|asst\.?\s*prof\.?)\b/i.test(txt)) {
            return { tier: 3, label: 'Assistant Professor' };
        }
        if (/\b(?:associate\s+prof(?:essor)?|assoc\.?\s*prof\.?)\b/i.test(txt)) {
            return { tier: 2, label: 'Associate Professor' };
        }
        if (/\b(?:professor|prof\.?)\b/i.test(txt)) {
            return { tier: 1, label: 'Professor' };
        }
        if (/\b(?:senior\s+consultant|sr\.?\s*consultant|chief\s+consultant|principal|director)\b/i.test(txt)) {
            return { tier: 4, label: 'Senior Consultant' };
        }
        if (/\bconsultant\b/i.test(txt)) {
            return { tier: 5, label: 'Consultant' };
        }
        if (/\b(?:specialist|registrar|register|resident|surgeon|physician|lecturer)\b/i.test(txt)) {
            return { tier: 6, label: 'Specialist / Registrar' };
        }
        return null;
    };

    const rDesig = classify(dText);
    const rName = classify(nText);
    if (rDesig && rName) return rDesig.tier <= rName.tier ? rDesig : rName;
    return rDesig || rName || { tier: 7, label: 'Medical Specialist' };
}

export function compareDoctorsByHierarchy(a, b) {
    const tierA = getDoctorHierarchyRank(a).tier;
    const tierB = getDoctorHierarchyRank(b).tier;
    if (tierA !== tierB) return tierA - tierB;

    const expA = Number(a.experienceYears) || 0;
    const expB = Number(b.experienceYears) || 0;
    if (expA !== expB) return expB - expA;

    const rateA = (Number(a.totalReviews) > 0 ? Number(a.rating) : 0) || 0;
    const rateB = (Number(b.totalReviews) > 0 ? Number(b.rating) : 0) || 0;
    if (rateA !== rateB) return rateB - rateA;

    return (Number(b.totalReviews) || 0) - (Number(a.totalReviews) || 0);
}
