import { useResumeStore } from '../../store/resumeStore';
import { useTranslation } from '../../i18n/useTranslation';
import Button from '../common/Button';
import Input from '../common/Input';
import Textarea from '../common/Textarea';
import FormField from '../common/FormField';

function ExperienceForm() {
  const experience = useResumeStore((state) => state.resume.experience);
  const addExperience = useResumeStore((state) => state.addExperience);
  const updateExperience = useResumeStore((state) => state.updateExperience);
  const removeExperience = useResumeStore((state) => state.removeExperience);
  const { t } = useTranslation();

  const handleDescriptionChange = (id: string, value: string) => {
    const lines = value.split('\n');
    updateExperience(id, {
      description: value,
      achievements: lines.filter((line) => line.trim() !== ''),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-gray-900">{t('experience')}</h2>
        <Button type="button" onClick={() => addExperience()}>
          {t('addExperience')}
        </Button>
      </div>

      <div className="space-y-6">
        {experience.map((exp, index) => (
          <div key={exp.id} className="border border-gray-200 rounded-lg p-4 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-medium text-gray-700">
                {t('workPlace')} {index + 1}
              </h3>
              <Button variant="danger" type="button" onClick={() => removeExperience(exp.id)}>
                {t('delete')}
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={t('company')} required>
                <Input
                  value={exp.company}
                  onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                  placeholder="Google"
                />
              </FormField>

              <FormField label={t('position')} required>
                <Input
                  value={exp.position}
                  onChange={(e) => updateExperience(exp.id, { position: e.target.value })}
                  placeholder="Frontend Developer"
                />
              </FormField>

              <FormField label={t('location')}>
                <Input
                  value={exp.location || ''}
                  onChange={(e) => updateExperience(exp.id, { location: e.target.value })}
                  placeholder={t('placeholderLocation')}
                />
              </FormField>

              <div className="grid grid-cols-2 gap-4">
                <FormField label={t('startDate')}>
                  <Input
                    type="month"
                    value={exp.startDate}
                    onChange={(e) => updateExperience(exp.id, { startDate: e.target.value })}
                  />
                </FormField>

                <FormField label={t('endDate')}>
                  <Input
                    type="month"
                    value={exp.endDate}
                    onChange={(e) => updateExperience(exp.id, { endDate: e.target.value })}
                    disabled={exp.current}
                  />
                </FormField>
              </div>
            </div>

            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={exp.current}
                onChange={(e) => updateExperience(exp.id, { current: e.target.checked })}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">{t('workHere')}</span>
            </label>

            <FormField label={t('description')}>
              <Textarea
                value={exp.achievements ? exp.achievements.join('\n') : ''}
                onChange={(e) => {
                  const lines = e.target.value.split('\n');
                  updateExperience(exp.id, {
                    achievements: lines.filter((line) => line.trim() !== ''),
                  });
                }}
                placeholder={t('experiencePlaceholder')}
                rows={6}
              />
            </FormField>

            <FormField label={t('technologies') || 'Стек технологий'}>
              <Input
                value={exp.techStack || ''}
                onChange={(e) => updateExperience(exp.id, { techStack: e.target.value })}
                placeholder="React, TypeScript, Node.js"
              />
            </FormField>
          </div>
        ))}

        {experience.length === 0 && (
          <p className="text-sm text-gray-500 text-center py-8">{t('noExperience')}</p>
        )}
      </div>
    </div>
  );
}

export default ExperienceForm;
