// import { client } from '@devrev/typescript-sdk';
// import fetch from 'node-fetch';

// // Airtable → DevRev sync function
// export const fetch_airtable_data = async (
//   airtablebaseid: string,
//   airtabletableid: string,
//   airtabletoken: string,
//   devrevSDK: any,
//   devrevPAT: string,
//   API_BASE: string
// ) => {
//   if (!airtablebaseid || !airtabletableid || !airtabletoken) {
//     throw new Error('Airtable base ID, table ID, and token are required.');
//   }

//   const url = `https://api.airtable.com/v0/${airtablebaseid}/${airtabletableid}`;
//   console.log('url---->' + url);

//   try {
//     const response = await fetch(url, {
//       method: 'GET',
//       headers: {
//         Authorization: `Bearer ${airtabletoken}`,
//         'Content-Type': 'application/json',
//       },
//     });

//     if (!response.ok) {
//       const text = await response.text();
//       throw new Error(`Airtable API error: ${response.status} - ${text}`);
//     }

//     const data = await response.json();
//     console.log('[SNAP-IN] Airtable data fetched:', JSON.stringify(data));

//     //start
//     //start
//     for (const record of data.records) {
//       const accountName = record.fields?.Name;

//       if (!accountName) {
//         console.log('[SNAP-IN] Skipping record without Name');
//         continue;
//       }

//       console.log(`[SNAP-IN] Creating DevRev Account: ${accountName}`);

//       const devrevToken = devrevPAT; // OR service_account_token if needed
//       const devrevEndpoint = `${API_BASE}/accounts.create`;

//       let accountId = null;
//       let revOrgId = null;

//       try {
//         const createResponse = await fetch(devrevEndpoint, {
//           method: 'POST',
//           headers: {
//             Authorization: `Bearer ${devrevToken}`,
//             'Content-Type': 'application/json',
//             Accept: 'application/json',
//           },
//           body: JSON.stringify({
//             display_name: accountName,
//           }),
//         });

//         const createResult = await createResponse.json();
//         const acctJson = await createResponse.json();

//         if (!createResponse.ok) {
//           console.error('[SNAP-IN] Account creation failed:', createResponse.status, createResult);
//           continue;
//         }
//         accountId = acctJson.account.id;
//       revOrgId = acctJson.default_rev_org.id;
//       console.log("[SNAP-IN] Account Created:", accountId, "| RevOrg:", revOrgId);


//         console.log('[SNAP-IN] Account created:', createResult);
//       } catch (err: any) {
//         console.error('[SNAP-IN] Error creating DevRev Account:', err.message || err);
//         continue;
//       }
//       //new contat crete

     
//       //ends here
//     }
//     //ends

//     //ends
//   } catch (error: any) {
//     console.error('[SNAP-IN] Error fetching Airtable data:', error.message);
//     throw error;
//   }
// };

// // Handle single event
// export const handleEvent = async (event: any) => {
//   try {
//     console.log('[SNAP-IN] Event triggered:', event.event_type);

//     const { global_values } = event.input_data;
//     const { airtablebaseid, airtabletableid, airtabletoken } = global_values;

//     // DevRev SDK setup
//     const devrevPAT = event.context.secrets.service_account_token;
//     const API_BASE = event.execution_metadata.devrev_endpoint;
//     const devrevSDK = client.setup({ endpoint: API_BASE, token: devrevPAT });

//     console.log('[SNAP-IN] DevRev SDK initialized');

//     // Call Airtable → DevRev sync
//     await fetch_airtable_data(airtablebaseid, airtabletableid, airtabletoken, devrevSDK, devrevPAT, API_BASE);

//     console.log('[SNAP-IN] Sync completed successfully');
//   } catch (err: any) {
//     console.error('[SNAP-IN ERROR]', err?.message || err);
//     throw err;
//   }
// };

// // Handle batch events
// export const run = async (events: any[]) => {
//   for (const event of events) {
//     await handleEvent(event);
//   }
// };

// export default run;
import { client } from '@devrev/typescript-sdk';
import fetch from 'node-fetch';

// Airtable → DevRev sync function
export const fetch_airtable_data = async (
  airtableBaseId: string,
  airtableAccountTableId: string,
  airtableContactTableId: string, // Contact table
  airtableToken: string,
  devrevSDK: any,
  devrevPAT: string,
  API_BASE: string
) => {
  if (!airtableBaseId || !airtableAccountTableId || !airtableToken || !airtableContactTableId) {
    throw new Error('Airtable base ID, table IDs, and token are required.');
  }

  const accountUrl = `https://api.airtable.com/v0/${airtableBaseId}/${airtableAccountTableId}`;
  console.log('Fetching Airtable accounts from:', accountUrl);

  try {
    const accountResp = await fetch(accountUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${airtableToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!accountResp.ok) {
      const text = await accountResp.text();
      throw new Error(`Airtable Account API error: ${accountResp.status} - ${text}`);
    }

    const accountData = await accountResp.json();
    console.log('[SNAP-IN] Airtable accounts fetched:', JSON.stringify(accountData));

    for (const record of accountData.records) {
      const accountName = record.fields?.Name;
      const contactIds = record.fields?.Contact || [];

      if (!accountName) {
        console.log('[SNAP-IN] Skipping account record without Name');
        continue;
      }

      // 1️⃣ Create DevRev Account
      let accountId: string | null = null;
      let revOrgId: string | null = null;

      try {
        const createAccountResp = await fetch(`${API_BASE}/accounts.create`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${devrevPAT}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ display_name: accountName }),
        });

        const accountJson = await createAccountResp.json();
        if (!createAccountResp.ok) {
          console.error('[SNAP-IN] Account creation failed:', createAccountResp.status, accountJson);
          continue;
        }

        accountId = accountJson.account.id;
        revOrgId = accountJson.default_rev_org.id;
        console.log(`[SNAP-IN] Account created: ${accountName} | AccountId: ${accountId} | RevOrg: ${revOrgId}`);
      } catch (err: any) {
        console.error('[SNAP-IN] Error creating DevRev Account:', err.message || err);
        continue;
      }

      // 2️⃣ Fetch Contacts and create DevRev Person
      for (const contactId of contactIds) {
        try {
          const contactResp = await fetch(`https://api.airtable.com/v0/${airtableBaseId}/${airtableContactTableId}/${contactId}`, {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${airtableToken}`,
              'Content-Type': 'application/json',
            },
          });

          if (!contactResp.ok) {
            const text = await contactResp.text();
            console.error(`[SNAP-IN] Error fetching contact ${contactId}:`, text);
            continue;
          }

          const contactData = await contactResp.json();
          const contactFields = contactData.fields || {};
          const personName = contactFields.Name;
          const personEmail = contactFields.Email || '';
          const personPhone = contactFields.Phone || '';

          if (!personName) {
            console.log(`[SNAP-IN] Skipping contact without Name: ${contactId}`);
            continue;
          }

          // Create Person in DevRev associated with Account
          const createPersonResp = await fetch(`${API_BASE}/people.create`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${devrevPAT}`,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              display_name: personName,
              email: personEmail,
              phone: personPhone,
              account_id: accountId, // Associate with Account
            }),
          });

          const personJson = await createPersonResp.json();
          if (!createPersonResp.ok) {
            console.error('[SNAP-IN] Person creation failed:', createPersonResp.status, personJson);
            continue;
          }

          console.log(`[SNAP-IN] Person created: ${personName} | Associated AccountId: ${accountId}`);
        } catch (err: any) {
          console.error('[SNAP-IN] Error creating DevRev Person:', err.message || err);
        }
      }
    }
  } catch (error: any) {
    console.error('[SNAP-IN] Error fetching Airtable data:', error.message);
    throw error;
  }
};

// Handle single event
export const handleEvent = async (event: any) => {
  try {
    console.log('[SNAP-IN] Event triggered:', event.event_type);

    const { global_values } = event.input_data;
    const { airtablebaseid, airtabletableid, airtabletoken, airtablecontacttableid } = global_values;

    const devrevPAT = event.context.secrets.service_account_token;
    const API_BASE = event.execution_metadata.devrev_endpoint;
    const devrevSDK = client.setup({ endpoint: API_BASE, token: devrevPAT });

    console.log('[SNAP-IN] DevRev SDK initialized');

    await fetch_airtable_data(
      airtablebaseid,
      airtabletableid,
      airtablecontacttableid,
      airtabletoken,
      devrevSDK,
      devrevPAT,
      API_BASE
    );

    console.log('[SNAP-IN] Sync completed successfully');
  } catch (err: any) {
    console.error('[SNAP-IN ERROR]', err?.message || err);
    throw err;
  }
};

// Handle batch events
export const run = async (events: any[]) => {
  for (const event of events) {
    await handleEvent(event);
  }
};

export default run;
