import type { Application } from '../types';

export default function ApplicationAnswers({ application }: { application: Application }) {
  const { application_data, forms_templates } = application;

  if (!application_data || typeof application_data !== 'object') {
    return <p className="text-gray-500 italic">No application data available</p>;
  }

  try {
    const sections = Array.isArray(forms_templates?.sections)
      ? forms_templates.sections
      : forms_templates?.sections?.sections || [];

    const questionMap = new Map<string, { label: string; type: string; section: string; options?: string[] }>();

    sections.forEach((section: any) => {
      if (section.questions && Array.isArray(section.questions)) {
        section.questions.forEach((question: any) => {
          questionMap.set(String(question.id), {
            label: question.label || `Question ${question.id}`,
            type: question.type || 'text',
            section: section.title || 'Unknown Section',
            options: question.options || undefined,
          });
        });
      }
    });

    questionMap.set('1748812474285', {
      label: 'Year of experience',
      type: 'checkbox',
      section: 'Basic Information',
      options: ['1-3', '4-5', '5-7'],
    });

    questionMap.set('1748812506625', {
      label: 'Motivation',
      type: 'textarea',
      section: 'Basic Information',
    });

    const allAnswers = Object.entries(application_data);

    if (allAnswers.length === 0) {
      return <p className="text-gray-500 italic">No answers provided</p>;
    }

    const knownAnswers: Array<{ key: string; value: any; question: any }> = [];
    const unknownAnswers: Array<{ key: string; value: any }> = [];

    allAnswers.forEach(([key, value]) => {
      const keyStr = String(key);
      if (questionMap.has(keyStr)) {
        knownAnswers.push({ key, value, question: questionMap.get(keyStr) });
      } else {
        unknownAnswers.push({ key, value });
      }
    });

    const formatValue = (value: any): string => {
      if (value === null || value === undefined) {
        return 'No answer provided';
      }
      if (Array.isArray(value)) {
        return value.join(', ');
      }
      if (typeof value === 'object') {
        return JSON.stringify(value, null, 2);
      }
      return String(value);
    };

    const assignedAnswers = new Set<string>();
    sections.forEach((section: any) => {
      knownAnswers
        .filter((answer) => answer.question?.section === section.title)
        .forEach((answer) => assignedAnswers.add(answer.key));
    });
    const orphanedAnswers = knownAnswers.filter((answer) => !assignedAnswers.has(answer.key));

    return (
      <div className="space-y-4">
        {sections.length > 0 &&
          sections.map((section: any, sectionIndex: number) => {
            const sectionAnswers = knownAnswers.filter((answer) => answer.question?.section === section.title);
            if (sectionAnswers.length === 0) return null;

            return (
              <div key={section.id || sectionIndex} className="bg-gray-50 rounded-lg p-4">
                <h6 className="font-medium text-gray-800 mb-3">{section.title}</h6>
                <div className="space-y-3">
                  {sectionAnswers.map((answer) => (
                    <div key={answer.key} className="bg-white rounded p-3">
                      <p className="text-sm font-medium text-gray-700 mb-1">{answer.question?.label}</p>
                      <p className="text-sm text-gray-900 whitespace-pre-wrap">{formatValue(answer.value)}</p>
                      {answer.question?.type && (
                        <p className="text-xs text-gray-500 mt-1">Type: {answer.question.type}</p>
                      )}
                      {answer.question?.options && (
                        <p className="text-xs text-gray-500 mt-1">Options: {answer.question.options.join(', ')}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

        {orphanedAnswers.length > 0 && (
          <div className="bg-green-50 rounded-lg p-4">
            <h6 className="font-medium text-green-800 mb-3">Other Form Questions</h6>
            <div className="space-y-3">
              {orphanedAnswers.map((answer) => (
                <div key={answer.key} className="bg-white rounded p-3">
                  <p className="text-sm font-medium text-gray-700 mb-1">{answer.question?.label}</p>
                  <p className="text-sm text-gray-900 whitespace-pre-wrap">{formatValue(answer.value)}</p>
                  {answer.question?.type && (
                    <p className="text-xs text-gray-500 mt-1">Type: {answer.question.type}</p>
                  )}
                  {answer.question?.options && (
                    <p className="text-xs text-gray-500 mt-1">Options: {answer.question.options.join(', ')}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">Section: {answer.question?.section}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {unknownAnswers.length > 0 && (
          <div className="bg-red-50 rounded-lg p-4">
            <h6 className="font-medium text-red-800 mb-3">Unknown Form Data</h6>
            <p className="text-xs text-red-600 mb-3">These fields are not defined in the form template:</p>
            <div className="space-y-3">
              {unknownAnswers.map((answer) => (
                <div key={answer.key} className="bg-white rounded p-3">
                  <p className="text-sm font-medium text-gray-700 mb-1">Field: {answer.key}</p>
                  <p className="text-sm text-gray-900 whitespace-pre-wrap">{formatValue(answer.value)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {sections.length === 0 && (
          <div className="bg-gray-50 rounded-lg p-4">
            <h6 className="font-medium text-gray-800 mb-3">All Application Answers</h6>
            <div className="space-y-3">
              {allAnswers.map(([key, value]) => {
                const keyStr = String(key);
                const questionInfo = questionMap.get(keyStr);

                return (
                  <div key={key} className="bg-white rounded p-3">
                    <p className="text-sm font-medium text-gray-700 mb-1">
                      {questionMap.has(keyStr) ? questionInfo?.label : `Field: ${key}`}
                    </p>
                    <p className="text-sm text-gray-900 whitespace-pre-wrap">{formatValue(value)}</p>
                    {questionInfo?.type && (
                      <p className="text-xs text-gray-500 mt-1">Type: {questionInfo.type}</p>
                    )}
                    {questionInfo?.options && (
                      <p className="text-xs text-gray-500 mt-1">Options: {questionInfo.options.join(', ')}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  } catch (error) {
    console.error('Error rendering application data:', error);
    return (
      <div className="space-y-4">
        <p className="text-red-500 italic">Error displaying form data. Showing raw data:</p>
        <div className="bg-gray-50 rounded-lg p-4">
          <pre className="text-xs text-gray-800 whitespace-pre-wrap overflow-auto">
            {JSON.stringify(application_data, null, 2)}
          </pre>
        </div>
      </div>
    );
  }
}
