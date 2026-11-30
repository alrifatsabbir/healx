/**
 * Shared utilities for doctor seniority hierarchy ranking and consultation fee normalization.
 */

export function computeDefaultFollowUpFee(initialFee) {
    const num = Number(initialFee);
    if (!Number.isFinite(num) || num <= 0) return 500;
    // Standard clinical follow-up/report-check within 30 days is half or less, rounded down cleanly to 50 BDT
    return Math.max(0, Math.floor((num * 0.5) / 50) * 50);
}

export function getDoctorHierarchyRank(doc) {
    const dText = String(doc?.designation || '').trim();
    const nText = String(doc?.name || '').trim();

    const classify = (txt) => {
        if (!txt) return null;
        // Order matters: check Assistant/Associate BEFORE plain Professor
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

export function normalizeChamberFees(chamber) {
    if (!chamber) return chamber;
    const fee = Number(chamber.fee) > 0 ? Number(chamber.fee) : 1000;
    const hasFollowUp = chamber.followUpFee !== undefined && chamber.followUpFee !== null && chamber.followUpFee !== '';
    const followUpFee = hasFollowUp ? Math.max(0, Number(chamber.followUpFee)) : computeDefaultFollowUpFee(fee);
    const followUpWindowDays = Number(chamber.followUpWindowDays) > 0 ? Number(chamber.followUpWindowDays) : 30;
    return {
        ...chamber,
        fee,
        followUpFee,
        followUpWindowDays,
    };
}

export function normalizeDoctorRecord(doc) {
    if (!doc) return doc;
    const rank = getDoctorHierarchyRank(doc);
    const chambers = Array.isArray(doc.chambers)
        ? doc.chambers.map((c) => normalizeChamberFees(c))
        : [];
    return {
        ...doc,
        hierarchyRank: rank.tier,
        hierarchyLabel: rank.label,
        chambers,
    };
}

export function compareDoctorsByHierarchy(a, b) {
    const tierA = a.hierarchyRank || getDoctorHierarchyRank(a).tier;
    const tierB = b.hierarchyRank || getDoctorHierarchyRank(b).tier;
    if (tierA !== tierB) return tierA - tierB;

    const expA = Number(a.experienceYears) || 0;
    const expB = Number(b.experienceYears) || 0;
    if (expA !== expB) return expB - expA;

    const rateA = (Number(a.totalReviews) > 0 ? Number(a.rating) : 0) || 0;
    const rateB = (Number(b.totalReviews) > 0 ? Number(b.rating) : 0) || 0;
    if (rateA !== rateB) return rateB - rateA;

    return (Number(b.totalReviews) || 0) - (Number(a.totalReviews) || 0);
}
