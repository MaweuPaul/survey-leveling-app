// Utility functions for exporting survey data

/**
 * Generate a CSV file from survey data and download it
 * @param {Object} survey - The survey data object
 */
export const exportToCsv = (survey) => {
  if (!survey) return;

  // Initialize headers and rows for the CSV
  const headers = ['Point', 'Station', 'BS (m)', 'IS (m)', 'FS (m)', 'RL (m)'];

  // Check if we need to add column headers based on calculation method
  const isHeightOfCollimation =
    survey.calculationType === 'heightOfCollimation' ||
    survey.calculationType === 'hoc' ||
    survey.calculations?.calculationType === 'heightOfCollimation' ||
    survey.calculations?.calculationType === 'hoc';

  if (isHeightOfCollimation) {
    headers.push('HoC (m)', 'Distance (m)');
  } else {
    headers.push('Rise (m)', 'Fall (m)', 'Distance (m)');
  }

  headers.push('Remarks');

  // Format data for CSV
  const rows = [];

  // Add the header row
  rows.push(headers.join(','));

  // Add data rows from survey points
  if (survey.points && survey.points.length > 0) {
    survey.points.forEach((point, index) => {
      const row = [
        point.pointId || `P${index + 1}`,
        point.stationName || '',
        formatCsvValue(point.backSight),
        formatCsvValue(point.intermediateSight),
        formatCsvValue(point.foreSight),
        formatCsvValue(point.reducedLevel),
      ];

      if (isHeightOfCollimation) {
        row.push(
          formatCsvValue(point.heightOfCollimation),
          formatCsvValue(point.interval || 0)
        );
      } else {
        row.push(
          formatCsvValue(point.rise),
          formatCsvValue(point.fall),
          formatCsvValue(point.interval || 0)
        );
      }

      row.push(quoteIfNeeded(point.remarks || ''));

      rows.push(row.join(','));
    });
  }

  // Create survey summary section
  rows.push('\nSurvey Summary');

  // Add survey metadata
  rows.push(`Project,${quoteIfNeeded(survey.projectName || '')}`);
  rows.push(`Location,${quoteIfNeeded(survey.projectLocation || '')}`);
  rows.push(`Company,${quoteIfNeeded(survey.company || '')}`);
  rows.push(`Surveyor,${quoteIfNeeded(survey.surveyor || '')}`);
  rows.push(
    `Date,${survey.date ? new Date(survey.date).toLocaleDateString() : ''}`
  );
  rows.push(`Benchmark Elevation,${formatCsvValue(survey.benchmarkElevation)}`);
  rows.push(
    `Calculation Method,${
      isHeightOfCollimation ? 'Height of Collimation' : 'Rise and Fall'
    }`
  );

  // Add calculation summaries if available
  if (survey.summary) {
    const summary = survey.summary;

    if (summary.calculations) {
      rows.push('\nCalculations');
      rows.push(`BS Sum,${formatCsvValue(summary.calculations.backSightSum)}`);
      rows.push(`FS Sum,${formatCsvValue(summary.calculations.foreSightSum)}`);
      rows.push(
        `IS Sum,${formatCsvValue(summary.calculations.intermediateSightSum)}`
      );

      if (!isHeightOfCollimation) {
        rows.push(`Rise Sum,${formatCsvValue(summary.calculations.riseSum)}`);
        rows.push(`Fall Sum,${formatCsvValue(summary.calculations.fallSum)}`);
      }
    }

    if (summary.arithmeticCheck) {
      rows.push('\nArithmetic Check');
      rows.push(`BS - FS,${formatCsvValue(summary.arithmeticCheck.bsMinusFs)}`);
      rows.push(
        `Last - First RL,${formatCsvValue(
          summary.arithmeticCheck.lastMinusFirstRL
        )}`
      );

      if (!isHeightOfCollimation) {
        rows.push(
          `Rise - Fall,${formatCsvValue(summary.arithmeticCheck.riseMinusFall)}`
        );
      }

      rows.push(`Is Valid,${summary.arithmeticCheck.isValid ? 'Yes' : 'No'}`);
    }
  }

  // Create and download the CSV file
  const csvContent = rows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  // Create file name based on survey data
  const fileName = `Survey_${survey.surveyId || 'export'}_${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Print the survey view by opening a nicely formatted page in a new window
 * @param {Object} survey - The survey data object
 */
export const printSurvey = (survey) => {
  if (!survey) return;

  // Check calculation method
  const isHeightOfCollimation =
    survey.calculationType === 'heightOfCollimation' ||
    survey.calculationType === 'hoc' ||
    survey.calculations?.calculationType === 'heightOfCollimation' ||
    survey.calculations?.calculationType === 'hoc';

  // Get summary data
  const summary = survey.summary || {};

  // Create a new window for printing
  const printWindow = window.open('', '_blank');

  // Format date if available
  const formattedDate = survey.date
    ? new Date(survey.date).toLocaleDateString()
    : '';

  // Prepare the HTML content for the print window
  let htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Survey ${survey.surveyId || ''} - Print View</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          line-height: 1.5;
          color: #333;
          margin: 0;
          padding: 20px;
        }
        .page-header {
          text-align: center;
          margin-bottom: 20px;
          padding-bottom: 10px;
          border-bottom: 1px solid #ddd;
        }
        .logo {
          max-width: 150px;
          margin-bottom: 10px;
        }
        h1 {
          margin: 0 0 5px 0;
          font-size: 24px;
        }
        .subtitle {
          font-size: 16px;
          color: #666;
          margin: 0;
        }
        .info-section {
          display: flex;
          flex-wrap: wrap;
          margin: 20px 0;
          gap: 20px;
        }
        .info-card {
          flex: 1;
          min-width: 250px;
          border: 1px solid #ddd;
          border-radius: 5px;
          padding: 15px;
          background-color: #f9f9f9;
        }
        .info-card h2 {
          margin-top: 0;
          font-size: 16px;
          border-bottom: 1px solid #ddd;
          padding-bottom: 8px;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
        }
        .info-label {
          color: #666;
        }
        .info-value {
          font-weight: 500;
          text-align: right;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
        }
        th, td {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: center;
        }
        th {
          background-color: #f2f2f2;
          font-weight: 600;
        }
        tr:nth-child(even) {
          background-color: #f9f9f9;
        }
        .positive {
          color: #2e7d32;
        }
        .negative {
          color: #c62828;
        }
        .benchmark {
          background-color: #e3f2fd !important;
        }
        .page-footer {
          text-align: center;
          margin-top: 30px;
          font-size: 12px;
          color: #666;
          border-top: 1px solid #ddd;
          padding-top: 10px;
        }
        @media print {
          body { margin: 0; padding: 10px; }
          .no-print { display: none; }
          .page-break { page-break-after: always; }
        }
        .print-button {
          background-color: #f5d742;
          color: black;
          border: none;
          padding: 10px 20px;
          font-size: 16px;
          cursor: pointer;
          border-radius: 4px;
          margin-bottom: 20px;
        }
      </style>
    </head>
    <body>
      <button class="print-button no-print" onclick="window.print()">Print Survey</button>
      
      <div class="page-header">
        <h1>Levelling Survey</h1>
        <p class="subtitle">ID: ${
          survey.surveyId || ''
        } &middot; Date: ${formattedDate}</p>
      </div>
      
      <div class="info-section">
        <div class="info-card">
          <h2>Project Information</h2>
          <div class="info-row">
            <span class="info-label">Project:</span>
            <span class="info-value">${survey.projectName || ''}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Location:</span>
            <span class="info-value">${survey.projectLocation || ''}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Company:</span>
            <span class="info-value">${survey.company || ''}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Surveyor:</span>
            <span class="info-value">${survey.surveyor || ''}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Weather:</span>
            <span class="info-value">${survey.weather || ''}</span>
          </div>
        </div>
        
        <div class="info-card">
          <h2>Survey Setup</h2>
          <div class="info-row">
            <span class="info-label">Benchmark Elevation:</span>
            <span class="info-value">${formatValue(
              survey.benchmarkElevation
            )} m</span>
          </div>
          <div class="info-row">
            <span class="info-label">Total Distance:</span>
            <span class="info-value">${formatValue(
              summary.totalDistance || 0
            )} m</span>
          </div>
          <div class="info-row">
            <span class="info-label">Points:</span>
            <span class="info-value">${survey.points?.length || 0}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Survey Type:</span>
            <span class="info-value">Levelling</span>
          </div>
        </div>
        
        <div class="info-card">
          <h2>Calculations</h2>
          <div class="info-row">
            <span class="info-label">Total Rise:</span>
            <span class="info-value positive">
              ${formatValue(
                summary.riseSum || summary.calculations?.riseSum || 0
              )} m
            </span>
          </div>
          <div class="info-row">
            <span class="info-label">Total Fall:</span>
            <span class="info-value negative">
              ${formatValue(
                summary.fallSum || summary.calculations?.fallSum || 0
              )} m
            </span>
          </div>
          <div class="info-row">
            <span class="info-label">Method:</span>
            <span class="info-value">
              ${
                isHeightOfCollimation
                  ? 'Height of Collimation'
                  : 'Rise and Fall'
              }
            </span>
          </div>
          <div class="info-row">
            <span class="info-label">Status:</span>
            <span class="info-value" style="color: ${
              summary.arithmeticCheck?.isValid ? '#2e7d32' : '#c62828'
            }">
              ${summary.arithmeticCheck?.isValid ? 'Valid' : 'Requires Review'}
            </span>
          </div>
        </div>
      </div>
      
      <div class="info-section">
        <div class="info-card">
          <h2>Arithmetic Check</h2>
          <div class="info-row">
            <span class="info-label">BS - FS:</span>
            <span class="info-value">${formatValue(
              summary.arithmeticCheck?.bsMinusFs
            )} m</span>
          </div>
          <div class="info-row">
            <span class="info-label">Last - First RL:</span>
            <span class="info-value">${formatValue(
              summary.arithmeticCheck?.lastMinusFirstRL
            )} m</span>
          </div>
          ${
            !isHeightOfCollimation
              ? `
          <div class="info-row">
            <span class="info-label">Closure Error:</span>
            <span class="info-value">${formatValue(
              summary.closingError || 0
            )} m</span>
          </div>
          `
              : ''
          }
          <div class="info-row">
            <span class="info-label">Is Valid:</span>
            <span class="info-value" style="color: ${
              summary.arithmeticCheck?.isValid ? '#2e7d32' : '#c62828'
            }">
              ${summary.arithmeticCheck?.isValid ? 'Yes' : 'No'}
            </span>
          </div>
        </div>
        
        <div class="info-card">
          <h2>Calculation Sums</h2>
          <div class="info-row">
            <span class="info-label">BS Sum:</span>
            <span class="info-value">${formatValue(
              summary.calculations?.backSightSum
            )} m</span>
          </div>
          <div class="info-row">
            <span class="info-label">FS Sum:</span>
            <span class="info-value">${formatValue(
              summary.calculations?.foreSightSum
            )} m</span>
          </div>
          <div class="info-row">
            <span class="info-label">IS Sum:</span>
            <span class="info-value">${formatValue(
              summary.calculations?.intermediateSightSum
            )} m</span>
          </div>
          <div class="info-row">
            <span class="info-label">Difference:</span>
            <span class="info-value">
              ${formatValue(
                summary.calculations?.riseFallDifference ||
                  summary.calculations?.sumDifference
              )} m
            </span>
          </div>
        </div>
      </div>
      
      <table>
        <thead>
          <tr>
            <th>Point</th>
            <th>Station</th>
            <th>BS (m)</th>
            <th>IS (m)</th>
            <th>FS (m)</th>
            ${
              !isHeightOfCollimation
                ? `
            <th>RL (m)</th>
            <th>Rise (m)</th>
            <th>Fall (m)</th>
            `
                : `
            <th>HoC (m)</th>
            <th>RL (m)</th>
            `
            }
            <th>Distance (m)</th>
            <th>Remarks</th>
          </tr>
        </thead>
        <tbody>
  `;

  // Add table rows for each survey point
  if (survey.points && survey.points.length > 0) {
    survey.points.forEach((point, index) => {
      // Determine if this is a benchmark point
      const isBenchmark = index === 0 || point.movementType === 'benchmark';

      // Determine rise/fall styling
      const hasRise =
        point.rise !== undefined && point.rise !== null && point.rise > 0;
      const hasFall =
        point.fall !== undefined && point.fall !== null && point.fall > 0;

      // Create HTML for the table row
      htmlContent += `
        <tr class="${isBenchmark ? 'benchmark' : ''}">
          <td>${point.pointId || `P${index + 1}`}</td>
          <td>${point.stationName || '-'}</td>
          <td>${formatValue(point.backSight)}</td>
          <td>${formatValue(point.intermediateSight)}</td>
          <td>${formatValue(point.foreSight)}</td>
      `;

      if (!isHeightOfCollimation) {
        htmlContent += `
          <td>${formatValue(point.reducedLevel)}</td>
          <td class="${hasRise ? 'positive' : ''}">${
          hasRise ? formatValue(point.rise) : '-'
        }</td>
          <td class="${hasFall ? 'negative' : ''}">${
          hasFall ? formatValue(point.fall) : '-'
        }</td>
        `;
      } else {
        htmlContent += `
          <td>${formatValue(point.heightOfCollimation)}</td>
          <td>${formatValue(point.reducedLevel)}</td>
        `;
      }

      htmlContent += `
          <td>${point.interval || '0'}</td>
          <td>${point.remarks || '-'}</td>
        </tr>
      `;
    });
  }

  // Close the table and add footer
  htmlContent += `
        </tbody>
      </table>
      
      <div class="page-footer">
        <p>Generated on ${new Date().toLocaleString()}</p>
      </div>
    </body>
    </html>
  `;

  // Write the HTML to the new window and trigger print
  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
};

// Helper functions for formatting values

/**
 * Format a numeric value for display with proper decimal places
 * @param {number} value - The numeric value to format
 * @param {number} decimals - Number of decimal places to show
 * @returns {string} Formatted string representation of the value
 */
const formatValue = (value, decimals = 3) => {
  if (value === null || value === undefined) return '-';
  return Number(value).toFixed(decimals);
};

/**
 * Format a value for CSV export, handling null/undefined values
 * @param {any} value - The value to format for CSV
 * @returns {string} Formatted string for CSV
 */
const formatCsvValue = (value) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return value.toFixed(3);
  return value.toString();
};

/**
 * Add quotes around a string value if it contains commas
 * @param {string} value - The string value to check
 * @returns {string} Quoted string if needed, or original string
 */
const quoteIfNeeded = (value) => {
  if (!value) return '';
  if (value.includes(',')) return `"${value}"`;
  return value;
};
