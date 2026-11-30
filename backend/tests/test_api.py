import unittest
from fastapi.testclient import TestClient
from app.main import app

client=TestClient(app)

class ApiTests(unittest.TestCase):
    def test_health_reports_demo_when_no_key_is_configured(self):
        response=client.get('/api/health')
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['status'],'ok')

    def test_chat_uses_demonstration_bill_guidance(self):
        response=client.post('/api/chat',json={'message':'Please explain my electricity bill','selected_language':'en'})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['detected_intent'],'bill')
        self.assertEqual(response.json()['source_type'],'demonstration')

    def test_greeting_is_not_a_generic_fallback(self):
        response=client.post('/api/chat',json={'message':'Hello, how are you?','language_code':'en'})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['detected_intent'],'greeting')
        self.assertIn("I'm JANASETU",response.json()['answer'])

    def test_capability_question_gets_a_natural_answer(self):
        response=client.post('/api/chat',json={'message':'What can you do?','language_code':'en'})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['detected_intent'],'capabilities')
        self.assertIn('explain bills',response.json()['answer'])

    def test_income_certificate_request_gets_guidance(self):
        response=client.post('/api/chat',json={'message':'I want an income certificate','language_code':'en'})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['detected_intent'],'certificate')
        self.assertIn('Requirements vary by state',response.json()['answer'])

    def test_telugu_greeting_gets_telugu_response(self):
        response=client.post('/api/chat',json={'message':'మీరు ఎలా ఉన్నారు?','language_code':'te','preferred_response_language':'te'})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['response_language_code'],'te-IN')
        self.assertRegex(response.json()['answer'],r'[\u0c00-\u0c7f]')

    def test_sensitive_message_is_not_echoed(self):
        response=client.post('/api/chat',json={'message':'My OTP is 123456','selected_language':'en'})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['source_type'],'safety')
        self.assertNotIn('123456',response.json()['answer'])

    def test_empty_message_is_rejected(self):
        response=client.post('/api/chat',json={'message':'   ','selected_language':'en'})
        self.assertEqual(response.status_code,422)

    def test_translation_without_provider_returns_clear_unavailable_result(self):
        response=client.post('/api/translate',json={'text':'Good morning','target_language':'hi'})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['source_type'],'unavailable')

    def test_localhost_ip_frontend_is_allowed_by_cors(self):
        response=client.options('/api/chat',headers={'Origin':'http://127.0.0.1:5173','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.headers['access-control-allow-origin'],'http://127.0.0.1:5173')

    def test_translation_blocks_sensitive_text(self):
        response=client.post('/api/translate',json={'text':'My OTP is 654321','target_language':'hi'})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['source_type'],'safety')
        self.assertIsNone(response.json()['translated_text'])

    def test_telugu_demo_uses_telugu_script_and_response_locale(self):
        response=client.post('/api/chat',json={'message':'Please explain my electricity bill','selected_language':'te','language_code':'te','preferred_response_language':'te'})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['response_language_code'],'te-IN')
        self.assertRegex(response.json()['answer'],r'[\u0c00-\u0c7f]')

    def test_untranslated_demo_reports_english_response_locale_honestly(self):
        response=client.post('/api/chat',json={'message':'Please explain my electricity bill','language_code':'as','preferred_response_language':'as'})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['response_language_code'],'en-IN')
        self.assertTrue(response.json()['answer'].startswith('I can show this demonstration in English'))

    def test_bill_follow_up_uses_recent_conversation_context(self):
        response=client.post('/api/chat',json={'message':'What happens if I pay late?','language_code':'en','conversation_history':[{'role':'user','content':'Please explain my electricity bill.'},{'role':'assistant','content':'This sample bill is due on December 15.'}]})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['detected_intent'],'bill_follow_up')


    def test_action_catalog_is_simulation_only(self):
        response=client.get('/api/actions')
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['execution_mode'],'simulation')

    def test_action_plan_requires_approval_for_folder_creation(self):
        response=client.post('/api/actions/plan',json={'action':'create_folder','parameters':{'name':'Projects','parent':'Documents'}})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['status'],'awaiting_approval')
        self.assertTrue(response.json()['requires_approval'])

    def test_simulated_action_does_not_claim_real_execution(self):
        plan=client.post('/api/actions/plan',json={'action':'open_application','parameters':{'application':'notepad'}}).json()
        result=client.post('/api/actions/execute',json={'plan':plan,'approved':False})
        self.assertEqual(result.status_code,200)
        self.assertEqual(result.json()['status'],'simulated_success')
        self.assertFalse(result.json()['result']['performed'])

    def test_unknown_application_is_rejected(self):
        response=client.post('/api/actions/plan',json={'action':'open_application','parameters':{'application':'unknown-app'}})
        self.assertEqual(response.status_code,400)

if __name__=='__main__':unittest.main()
