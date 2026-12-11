import type { Metadata } from "next";
import { DesignSystemChrome } from "./_sections/chrome";
import { BrandSection, ColourSection, TypeSection, LayoutSection } from "./_sections/foundations";
import { ButtonsSection, InputsSection, StatusSection, RecordCardsSection, NavigationSection, OverlaysSection } from "./_sections/components";
import { TimelineSection, EvidenceSection, DataSection, StatesSection, EmergencySection, ShellSection, FormBuilderSection } from "./_sections/patterns";

export const metadata: Metadata = { title: "Design system", robots: { index: false, follow: false } };

export default function DesignSystemPage() {
  return (
    <DesignSystemChrome>
      <BrandSection />
      <ColourSection />
      <TypeSection />
      <LayoutSection />
      <ButtonsSection />
      <InputsSection />
      <StatusSection />
      <RecordCardsSection />
      <NavigationSection />
      <OverlaysSection />
      <TimelineSection />
      <EvidenceSection />
      <DataSection />
      <StatesSection />
      <EmergencySection />
      <ShellSection />
      <FormBuilderSection />
    </DesignSystemChrome>
  );
}
